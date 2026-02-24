process.loadEnvFile();

function envOrThrow(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

type APIConfig = {
  fileserverHits: number;
  dbURL: string;
};

export const API_CONFIG: APIConfig = {
  fileserverHits: 0,
  dbURL: envOrThrow("DB_URL"),
};
