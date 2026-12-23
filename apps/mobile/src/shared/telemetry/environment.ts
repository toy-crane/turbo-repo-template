declare const __DEV__: boolean;

/** Keeps what a developer does apart from what people do in every report. */
export const telemetryEnvironment = __DEV__ ? "development" : "production";
