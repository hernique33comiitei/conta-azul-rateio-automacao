from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    conta_azul_client_id: str = ""
    conta_azul_client_secret: str = ""
    conta_azul_redirect_uri: str = "https://www.contaazul.com"

    class Config:
        env_file = ".env"


settings = Settings()
