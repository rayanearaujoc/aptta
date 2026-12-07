"""
Aptta: servidor Flask para rodar o protótipo.

Funciona com qualquer uma destas organizações:
  - tudo dentro de templates/ (html + css/ js/ images/)
  - html em templates/ e css/ js/ images/ dentro de static/
  - html em templates/ e css/ js/ images/ soltos ao lado do app.py

Como rodar:
    pip install flask
    python app.py

Depois abra http://localhost:5000 no navegador.
"""
from pathlib import Path

from flask import Flask, abort, send_from_directory

BASE = Path(__file__).resolve().parent
# onde procurar os arquivos, nesta ordem
PASTAS = [BASE / "templates", BASE / "static", BASE]

app = Flask(__name__, static_folder=None)


def entregar(arquivo):
    for pasta in PASTAS:
        caminho = (pasta / arquivo).resolve()
        if pasta.resolve() in caminho.parents and caminho.is_file():
            return send_from_directory(pasta, arquivo)
    print(f"[aptta] arquivo não encontrado: {arquivo}")
    abort(404)


@app.route("/")
def inicio():
    return entregar("index.html")


@app.route("/<path:arquivo>")
def arquivos(arquivo):
    # bloqueia o próprio código do servidor
    if arquivo.endswith(".py"):
        abort(404)
    return entregar(arquivo)


if __name__ == "__main__":
    print("Pastas usadas:")
    for p in PASTAS:
        print("  ", p, "(existe)" if p.exists() else "(não existe)")
    print("Abra http://localhost:5000")
    app.run(host="0.0.0.0", port=5000, debug=True)
