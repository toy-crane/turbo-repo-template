import { dirname, join } from "node:path";

import { findSerialForAvd, resolveAndroidSdk } from "../dev/adapters/android";
import { developmentClientUrl } from "../dev/environment";
import type { Platform } from "../dev/options";
import {
  createSessionContext,
  requireSupabase,
  type SessionContext,
} from "../dev/session/context";
import { apiPort, metroPort } from "../dev/slots";
import { readState } from "../dev/state";
import {
  isSessionOpen,
  readNewestSession,
  restoreSeedAccounts,
  seedEmail,
} from "./accounts";
import type { FlowFile } from "./flow-files";
import { readLogin, writeLogin } from "./logins";
import { runMaestro } from "./maestro";

interface RunningSession {
  device: string;
  slot: number;
}

/** The device this worktree already holds. Flows never start a session. */
async function requireSession(
  context: SessionContext,
  platform: Platform
): Promise<RunningSession> {
  const record = readState(context.paths.statePath).worktrees[
    context.git.worktreePath
  ];
  const leased = record?.activePlatforms.includes(platform)
    ? record.devices[platform]
    : undefined;
  const device =
    platform === "android" && leased
      ? await findSerialForAvd(resolveAndroidSdk(), leased)
      : leased;

  if (!(record && device)) {
    throw new Error(
      `실행 중인 ${platform} 세션이 없습니다. 먼저 bun run dev ${platform}을 실행해 주세요.`
    );
  }

  return { device, slot: record.slot };
}

async function requireFixedAi(slot: number, platform: Platform): Promise<void> {
  const answer = await fetch(
    `http://127.0.0.1:${apiPort(slot)}/fixed-ai`
  ).catch(() => undefined);

  if (!answer?.ok) {
    throw new Error(
      `AI 답변이 정해진 API가 필요합니다. bun run dev ${platform} --fixed-ai를 실행해 주세요.`
    );
  }
}

export interface RunFlowInput {
  context: SessionContext;
  flow: FlowFile;
  /** Skip signing in when the device already holds the flow's account. */
  mayReuseLogin: boolean;
  platform: Platform;
}

export async function runFlow({
  context,
  flow,
  mayReuseLogin,
  platform,
}: RunFlowInput): Promise<boolean> {
  const { device, slot } = await requireSession(context, platform);
  const { database, mail } = context.supabasePorts;

  if (flow.needsFixedAi) {
    await requireFixedAi(slot, platform);
  }

  const accounts = await restoreSeedAccounts(
    database,
    context.git.worktreePath
  );
  const loginsPath = join(dirname(context.paths.statePath), "logins.json");
  const { account } = flow;
  const userId =
    account.kind === "seed" ? accounts.get(account.name) : undefined;

  if (account.kind === "seed" && !userId) {
    throw new Error(
      `시드 계정이 없습니다: ${account.name}. supabase/seeds/accounts.sql을 확인해 주세요.`
    );
  }

  const run = (reuseLogin: boolean) =>
    runMaestro({
      device,
      file: flow.path,
      variables: {
        APP_ID:
          platform === "ios"
            ? context.project.bundleIdentifier
            : context.project.androidPackage,
        APP_URL: developmentClientUrl(context.project.scheme, metroPort(slot)),
        EMAIL:
          account.kind === "seed"
            ? seedEmail(account.name)
            : `e2e-${Date.now().toString(36)}@example.test`,
        MAILPIT_URL: `http://127.0.0.1:${mail}`,
        REUSE_LOGIN: String(reuseLogin),
        SCHEME: context.project.scheme,
      },
    });
  const session = readLogin(loginsPath, device);
  const reusable =
    mayReuseLogin &&
    userId !== undefined &&
    session !== undefined &&
    (await isSessionOpen(database, session, userId));

  // Forgotten before the run, so an interrupted one never leaves a record that
  // describes a login the device no longer has.
  writeLogin(loginsPath, device, undefined);

  if (reusable && run(true)) {
    writeLogin(loginsPath, device, session);

    return true;
  }

  // The app's data may be gone while its session is still open on the server.
  // That attempt only cost a few seconds, so start over from the login screen.
  if (reusable) {
    await restoreSeedAccounts(database, context.git.worktreePath);
  }

  const passed = run(false);

  if (passed && mayReuseLogin && userId) {
    writeLogin(loginsPath, device, await readNewestSession(database, userId));
  }

  return passed;
}

export async function createFlowContext(cwd: string): Promise<SessionContext> {
  const context = await createSessionContext(cwd);

  await requireSupabase(context);

  return context;
}
