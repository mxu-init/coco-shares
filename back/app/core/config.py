from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL

BYTES_PER_MEGABYTE = 1024 * 1024


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str
    APP_VERSION: str
    APP_DESCRIPTION: str
    API_V1_PREFIX: str = "/api/v1"
    APP_TIMEZONE: str = "Europe/Madrid"

    DB_HOST: str
    DB_PORT: int = 5432
    DB_NAME: str
    DB_USER: str
    DB_PASSWORD: str
    DRIVER_NAME: str = "postgresql+psycopg"

    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60

    CORS_ORIGINS: str = "http://localhost:5173"
    FRONTEND_URL: str = "http://localhost:5173"

    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE_BYTES: int = 25 * BYTES_PER_MEGABYTE
    REPRESENTATION_TEMPLATE_PATH: str = "app/assets/representation_template.pdf"

    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""
    SMTP_USE_TLS: bool = True
    SMTP_TIMEOUT_SECONDS: int = 30
    REPRESENTATION_EMAIL: str = ""

    FIRST_ADMIN_EMAIL: str
    FIRST_ADMIN_PASSWORD: str
    FIRST_ADMIN_FIRST_NAME: str
    FIRST_ADMIN_LAST_NAME: str
    FIRST_ADMIN_TAX_ID: str

    @property
    def database_url(self) -> URL:
        return URL.create(
            drivername=self.DRIVER_NAME,
            username=self.DB_USER,
            password=self.DB_PASSWORD,
            host=self.DB_HOST,
            port=self.DB_PORT,
            database=self.DB_NAME,
        )

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


settings = Settings()
