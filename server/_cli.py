import uvicorn


def main() -> None:
    uvicorn.run("server.main:app", reload=True)
