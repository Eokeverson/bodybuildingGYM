from datetime import datetime

def registrar_log(usuario, acao):
    agora = datetime.now().strftime('%Y-%m-%d %H:%M')
    linha = f"[{agora}] {usuario} - {acao}\n"
    with open('log.txt', 'a', encoding='utf-8') as f:
        f.write(linha)