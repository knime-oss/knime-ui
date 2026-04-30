import consola, { type LogLevel, LogLevels, type LogType } from "consola";

const getLogLevelFromEnv = (): LogLevel => {
  const fromStorage = localStorage.getItem("KNIME_LOG_LEVEL");
  // @ts-expect-error (please add error description)
  const level: LogType =
    fromStorage ?? import.meta.env.KNIME_LOG_LEVEL ?? "warn";

  if (!(level in LogLevels)) {
    return LogLevels.warn;
  }

  return LogLevels[level];
};

export const setupLogger = () => {
  const customConsola = consola.create({
    level: getLogLevelFromEnv(),
  });

  consola.info("Injecting global logger");
  window.consola = customConsola;
};
