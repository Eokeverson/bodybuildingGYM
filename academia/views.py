import re
from functools import wraps
from flask import jsonify, request
from flask_login import login_user, logout_user, login_required, current_user
from academia import app, bcrypt, db
from academia.models import Aluno, Instrutor, Plano, Agenda
from academia.log import registrar_log

HORARIOS = {
    1: "08:00 às 10:00",
    2: "10:00 às 12:00",
    3: "13:00 às 15:00",
    4: "15:00 às 17:00",
    5: "17:00 às 19:00",
    6: "19:00 às 21:00"
}

from academia import login_manager

@login_manager.unauthorized_handler
def unauthorized():
    return jsonify({'error': 'Não autenticado. Faça login.'}), 401

def aluno_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not isinstance(current_user, Aluno):
            return jsonify({'error': 'Acesso restrito a alunos.'}), 403
        return f(*args, **kwargs)
    return decorated

def instrutor_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not isinstance(current_user, Instrutor):
            return jsonify({'error': 'Acesso restrito a instrutores.'}), 403
        return f(*args, **kwargs)
    return decorated

def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not isinstance(current_user, Instrutor) or not current_user.is_admin:
            return jsonify({'error': 'Acesso restrito a administradores.'}), 403
        return f(*args, **kwargs)
    return decorated

def serialize_plano(p):
    return {
        'id': p.id,
        'nome': p.nome,
        'preco': float(p.preco) if p.preco is not None else 0.0,
        'vantagens': p.vantagens or '',
        'desvantagens': p.desvantagens or ''
    }

def serialize_user(user):
    if not user or not user.is_authenticated:
        return None
    if isinstance(user, Aluno):
        return {
            'id': user.id,
            'nome': user.nome,
            'email': user.email,
            'telefone': user.telefone,
            'role': 'aluno',
            'is_admin': False,
            'id_plano': user.id_plano
        }
    return {
        'id': user.id,
        'nome': user.nome,
        'email': user.email,
        'telefone': user.telefone,
        'role': 'admin' if user.is_admin else 'instrutor',
        'is_admin': bool(user.is_admin)
    }

def validar_senha(senha):
    erros = []
    if senha and len(senha.encode('utf-8')) > 72:
        erros.append('no máximo 72 bytes')
    if not senha or len(senha) < 8:
        erros.append('mínimo de 8 caracteres')
    if senha and not re.search(r'[A-Z]', senha):
        erros.append('pelo menos uma letra maiúscula')
    if senha and not re.search(r'[0-9]', senha):
        erros.append('pelo menos um número')
    return erros

# HEALTH CHECK (AWS ALB Target Group)
@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'IronFit Flask API'}), 200

# SESSÃO ATUAL
@app.route('/api/auth/me', methods=['GET'])
def auth_me():
    if current_user.is_authenticated:
        return jsonify({'authenticated': True, 'user': serialize_user(current_user)}), 200
    return jsonify({'authenticated': False, 'user': None}), 200

# HOME / PLANOS PÚBLICOS
@app.route('/api/planos', methods=['GET'])
def listar_planos_publicos():
    planos = Plano.query.all()
    return jsonify({'planos': [serialize_plano(p) for p in planos]}), 200

# CADASTRO
@app.route('/api/cadastro/<tipo>', methods=['POST'])
def cadastro(tipo):
    if tipo not in ('aluno', 'instrutor'):
        return jsonify({'error': 'Tipo de cadastro inválido.'}), 400
    data = request.get_json() or {}
    nome = (data.get('nome') or '').strip()
    email = (data.get('email') or '').strip().lower()
    telefone = (data.get('telefone') or '').strip()
    senha = data.get('senha') or ''
    confirmacao = data.get('confirmacao_senha') or ''

    if len(nome) < 2 or len(nome) > 50:
        return jsonify({'error': 'O nome deve ter entre 2 e 50 caracteres.'}), 400
    if not email or '@' not in email:
        return jsonify({'error': 'Informe um e-mail válido.'}), 400
    if not telefone:
        return jsonify({'error': 'Informe o telefone.'}), 400
    if senha != confirmacao:
        return jsonify({'error': 'As senhas não coincidem.'}), 400
    erros_senha = validar_senha(senha)
    if erros_senha:
        return jsonify({'error': f'A senha precisa ter: {", ".join(erros_senha)}.'}), 400

    if Aluno.query.filter_by(email=email).first() or Instrutor.query.filter_by(email=email).first():
        return jsonify({'error': 'Este e-mail já está cadastrado.'}), 400

    try:
        senha_hash = bcrypt.generate_password_hash(senha.encode('utf-8')).decode('utf-8')
        if tipo == 'aluno':
            user = Aluno(nome=nome, email=email, telefone=telefone, senha=senha_hash)
        else:
            user = Instrutor(nome=nome, email=email, telefone=telefone, senha=senha_hash)
        db.session.add(user)
        db.session.commit()
        registrar_log(email, f"Cadastro de {tipo}")
        return jsonify({'message': 'Conta criada com sucesso! Faça login.'}), 201
    except Exception as e:
        db.session.rollback()
        registrar_log(email, f"Erro ao cadastrar {tipo}: {str(e)}")
        return jsonify({'error': 'Erro ao criar conta. Tente novamente.'}), 500

# LOGIN
@app.route('/api/login/<tipo>', methods=['POST'])
def login(tipo):
    if tipo not in ('aluno', 'instrutor'):
        return jsonify({'error': 'Tipo de login inválido.'}), 400
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    senha = data.get('senha') or ''

    model = Aluno if tipo == 'aluno' else Instrutor
    user = model.query.filter_by(email=email).first()
    if not user:
        registrar_log(email, "Tentativa de login falhou: E-mail não encontrado.")
        return jsonify({'error': 'E-mail não encontrado.'}), 401
    if not bcrypt.check_password_hash(user.senha, senha):
        registrar_log(email, "Tentativa de login falhou: Senha incorreta.")
        return jsonify({'error': 'Senha incorreta.'}), 401

    login_user(user)
    registrar_log(user.email, f"Login como {user.get_tipo()}")
    return jsonify({
        'message': f'Bem-vindo, {user.nome}!',
        'user': serialize_user(user)
    }), 200

# LOGOUT
@app.route('/api/logout', methods=['POST'])
@login_required
def logout():
    registrar_log(current_user.email, f"Logout de {current_user.get_tipo()}")
    logout_user()
    return jsonify({'message': 'Você saiu da sua conta.'}), 200

# ÁREA DO ALUNO
@app.route('/api/aluno/dashboard', methods=['GET'])
@login_required
@aluno_required
def dashboard_aluno():
    if not current_user.id_plano:
        return jsonify({'needs_plan': True}), 200

    plano_atual = db.session.get(Plano, current_user.id_plano)
    agendamento = current_user.agendamento
    instrutores = Instrutor.query.filter_by(is_admin=False).all()

    return jsonify({
        'needs_plan': False,
        'aluno': serialize_user(current_user),
        'plano': serialize_plano(plano_atual) if plano_atual else None,
        'agendamento': {
            'id': agendamento.id,
            'id_instrutor': agendamento.id_instrutor,
            'instrutor_nome': agendamento.instrutor.nome,
            'slot': agendamento.slot,
            'horario': agendamento.obter_horario_formatado()
        } if agendamento else None,
        'instrutores': [
            {
                'id': i.id,
                'nome': i.nome,
                'email': i.email,
                'slots_livres': i.slots_disponiveis(),
                'qtd_slots_livres': len(i.slots_disponiveis())
            } for i in instrutores
        ]
    }), 200

@app.route('/api/aluno/escolher-plano', methods=['POST'])
@login_required
@aluno_required
def escolher_plano():
    data = request.get_json() or {}
    id_plano = data.get('id_plano')
    if not id_plano:
        return jsonify({'error': 'Selecione um plano válido.'}), 400
    plano = db.session.get(Plano, int(id_plano))
    if not plano:
        return jsonify({'error': 'Plano não encontrado.'}), 404
    try:
        current_user.id_plano = plano.id
        db.session.commit()
        registrar_log(current_user.email, f"Escolha do plano {plano.nome}")
        return jsonify({'message': f'Plano {plano.nome} ativado com sucesso!', 'user': serialize_user(current_user)}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Erro ao ativar plano.'}), 500

@app.route('/api/aluno/trocar-plano', methods=['POST'])
@login_required
@aluno_required
def trocar_plano():
    data = request.get_json() or {}
    id_plano = data.get('id_plano')
    if not id_plano:
        return jsonify({'error': 'Selecione um plano válido.'}), 400
    id_plano = int(id_plano)
    if id_plano == current_user.id_plano:
        return jsonify({'error': 'Você já está neste plano.'}), 400
    plano = db.session.get(Plano, id_plano)
    if not plano:
        return jsonify({'error': 'Plano não encontrado.'}), 404
    try:
        plano_anterior = db.session.get(Plano, current_user.id_plano)
        current_user.id_plano = id_plano
        db.session.commit()
        ant_nome = plano_anterior.nome if plano_anterior else 'Nenhum'
        registrar_log(current_user.email, f"Troca de plano: {ant_nome} -> {plano.nome}")
        return jsonify({'message': f'Plano alterado para {plano.nome}!', 'user': serialize_user(current_user)}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Erro ao trocar plano.'}), 500

@app.route('/api/aluno/agendar', methods=['GET', 'POST'])
@login_required
@aluno_required
def agendar():
    if request.method == 'GET':
        if current_user.agendamento:
            return jsonify({'error': 'Você já possui um horário agendado.'}), 400
        instrutores = Instrutor.query.filter_by(is_admin=False).all()
        return jsonify({
            'horarios': HORARIOS,
            'instrutores': [
                {
                    'id': i.id,
                    'nome': i.nome,
                    'inicial': i.nome[0].upper() if i.nome else 'I',
                    'slots_livres': [
                        {'slot': s, 'horario': HORARIOS[s]} for s in i.slots_disponiveis()
                    ]
                } for i in instrutores
            ]
        }), 200

    if current_user.agendamento:
        return jsonify({'error': 'Você já possui um horário agendado.'}), 400

    data = request.get_json() or {}
    id_instrutor = data.get('id_instrutor')
    slot = data.get('slot')
    if not id_instrutor or not slot:
        return jsonify({'error': 'Selecione o instrutor e o horário.'}), 400

    instrutor_sel = db.session.get(Instrutor, int(id_instrutor))
    if not instrutor_sel:
        return jsonify({'error': 'Instrutor não encontrado.'}), 404

    slot = int(slot)
    if slot not in instrutor_sel.slots_disponiveis():
        return jsonify({'error': 'Este horário acabou de ser ocupado por outro aluno. Escolha outro.'}), 409

    try:
        ag = Agenda(id_aluno=current_user.id, id_instrutor=instrutor_sel.id, slot=slot)
        db.session.add(ag)
        db.session.commit()
        registrar_log(current_user.email, f"Agendamento com instrutor {instrutor_sel.nome} no horário {HORARIOS[slot]}")
        return jsonify({'message': 'Horário agendado com sucesso!'}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Erro ao agendar aula.'}), 500

@app.route('/api/aluno/cancelar-aula', methods=['POST'])
@login_required
@aluno_required
def cancelar_aula():
    agendamento = current_user.agendamento
    if not agendamento:
        return jsonify({'error': 'Você não possui horário agendado.'}), 400
    try:
        nome_instrutor = agendamento.instrutor.nome
        horario = agendamento.obter_horario_formatado()
        db.session.delete(agendamento)
        db.session.commit()
        registrar_log(current_user.email, f"Cancelamento de aula com {nome_instrutor} no horário {horario}")
        return jsonify({'message': 'Aula cancelada com sucesso.'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Erro ao cancelar aula.'}), 500

@app.route('/api/aluno/cancelar-inscricao', methods=['POST'])
@login_required
@aluno_required
def cancelar_inscricao():
    if not current_user.id_plano:
        return jsonify({'error': 'Você não possui uma inscrição ativa.'}), 400
    try:
        if current_user.agendamento:
            db.session.delete(current_user.agendamento)
        current_user.id_plano = None
        db.session.commit()
        registrar_log(current_user.email, "Cancelamento de inscrição na academia")
        logout_user()
        return jsonify({'message': 'Sua inscrição foi cancelada. Esperamos te ver novamente!'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Erro ao cancelar inscrição.'}), 500

@app.route('/api/perfil', methods=['PUT'])
@login_required
def editar_perfil():
    data = request.get_json() or {}
    nome = (data.get('nome') or '').strip()
    email = (data.get('email') or '').strip().lower()
    telefone = (data.get('telefone') or '').strip()

    if len(nome) < 2 or len(nome) > 50:
        return jsonify({'error': 'O nome deve ter entre 2 e 50 caracteres.'}), 400
    if not email or '@' not in email:
        return jsonify({'error': 'E-mail inválido.'}), 400
    if not telefone:
        return jsonify({'error': 'Telefone obrigatório.'}), 400

    if email != current_user.email:
        if Aluno.query.filter_by(email=email).first() or Instrutor.query.filter_by(email=email).first():
            return jsonify({'error': 'Este e-mail já está cadastrado.'}), 400

    try:
        current_user.nome = nome
        current_user.email = email
        current_user.telefone = telefone
        db.session.commit()
        registrar_log(current_user.email, "Edição do próprio perfil")
        return jsonify({'message': 'Perfil atualizado com sucesso!', 'user': serialize_user(current_user)}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Erro ao atualizar perfil.'}), 500

# ÁREA DO INSTRUTOR
@app.route('/api/instrutor/dashboard', methods=['GET'])
@login_required
@instrutor_required
def dashboard_instrutor():
    ag_map = {ag.slot: ag for ag in current_user.agendamentos}
    slots = []
    for num, horario in HORARIOS.items():
        ag = ag_map.get(num)
        slots.append({
            'slot': num,
            'horario': horario,
            'hora_inicio': horario.split(' às ')[0],
            'hora_fim': horario.split(' às ')[1],
            'ocupado': bool(ag),
            'aluno': {
                'nome': ag.aluno.nome,
                'email': ag.aluno.email
            } if ag else None
        })
    return jsonify({
        'instrutor': serialize_user(current_user),
        'total_alunos': len(current_user.agendamentos),
        'horarios_livres': 6 - len(current_user.agendamentos),
        'total_slots': 6,
        'slots': slots
    }), 200

# ÁREA DO ADMIN
@app.route('/api/admin/painel', methods=['GET'])
@login_required
@admin_required
def admin_painel():
    return jsonify({
        'total_alunos': Aluno.query.count(),
        'total_instrutores': Instrutor.query.filter_by(is_admin=False).count(),
        'total_planos': Plano.query.count(),
        'total_agendamentos': Agenda.query.count()
    }), 200

@app.route('/api/admin/alunos', methods=['GET'])
@login_required
@admin_required
def admin_alunos():
    alunos = Aluno.query.all()
    planos = {p.id: p.nome for p in Plano.query.all()}
    return jsonify({
        'alunos': [
            {
                'id': a.id,
                'nome': a.nome,
                'email': a.email,
                'telefone': a.telefone,
                'id_plano': a.id_plano,
                'plano_nome': planos.get(a.id_plano),
                'agendado': bool(a.agendamento)
            } for a in alunos
        ]
    }), 200

@app.route('/api/admin/alunos/<int:id>', methods=['GET', 'PUT', 'DELETE'])
@login_required
@admin_required
def admin_aluno_detail(id):
    aluno = db.session.get(Aluno, id)
    if not aluno:
        return jsonify({'error': 'Aluno não encontrado.'}), 404

    if request.method == 'GET':
        return jsonify({'usuario': {'id': aluno.id, 'nome': aluno.nome, 'email': aluno.email, 'telefone': aluno.telefone}}), 200

    if request.method == 'PUT':
        data = request.get_json() or {}
        nome = (data.get('nome') or '').strip()
        email = (data.get('email') or '').strip().lower()
        telefone = (data.get('telefone') or '').strip()
        if len(nome) < 2:
            return jsonify({'error': 'Nome inválido.'}), 400
        if email != aluno.email:
            if Aluno.query.filter_by(email=email).first() or Instrutor.query.filter_by(email=email).first():
                return jsonify({'error': 'Este e-mail já está cadastrado.'}), 400
        aluno.nome = nome
        aluno.email = email
        aluno.telefone = telefone
        db.session.commit()
        registrar_log(current_user.email, f"Edição do aluno {aluno.nome} (ID {id})")
        return jsonify({'message': f'Aluno {aluno.nome} atualizado com sucesso!'}), 200

    nome_aluno = aluno.nome
    if aluno.agendamento:
        db.session.delete(aluno.agendamento)
    db.session.delete(aluno)
    db.session.commit()
    registrar_log(current_user.email, f"Remoção do aluno {nome_aluno} (ID {id})")
    return jsonify({'message': f'Aluno {nome_aluno} removido com sucesso.'}), 200

@app.route('/api/admin/instrutores', methods=['GET'])
@login_required
@admin_required
def admin_instrutores():
    instrutores = Instrutor.query.filter_by(is_admin=False).all()
    return jsonify({
        'instrutores': [
            {
                'id': i.id,
                'nome': i.nome,
                'inicial': i.nome[0].upper() if i.nome else 'I',
                'email': i.email,
                'telefone': i.telefone,
                'qtd_alunos': len(i.agendamentos),
                'qtd_livres': len(i.slots_disponiveis())
            } for i in instrutores
        ]
    }), 200

@app.route('/api/admin/instrutores/<int:id>', methods=['GET', 'PUT', 'DELETE'])
@login_required
@admin_required
def admin_instrutor_detail(id):
    instrutor = db.session.get(Instrutor, id)
    if not instrutor:
        return jsonify({'error': 'Instrutor não encontrado.'}), 404
    if instrutor.is_admin:
        return jsonify({'error': 'Não é possível alterar/remover um administrador.'}), 403

    if request.method == 'GET':
        return jsonify({'usuario': {'id': instrutor.id, 'nome': instrutor.nome, 'email': instrutor.email, 'telefone': instrutor.telefone}}), 200

    if request.method == 'PUT':
        data = request.get_json() or {}
        nome = (data.get('nome') or '').strip()
        email = (data.get('email') or '').strip().lower()
        telefone = (data.get('telefone') or '').strip()
        if len(nome) < 2:
            return jsonify({'error': 'Nome inválido.'}), 400
        if email != instrutor.email:
            if Aluno.query.filter_by(email=email).first() or Instrutor.query.filter_by(email=email).first():
                return jsonify({'error': 'Este e-mail já está cadastrado.'}), 400
        instrutor.nome = nome
        instrutor.email = email
        instrutor.telefone = telefone
        db.session.commit()
        registrar_log(current_user.email, f"Edição do instrutor {instrutor.nome} (ID {id})")
        return jsonify({'message': f'Instrutor {instrutor.nome} atualizado com sucesso!'}), 200

    nome_instrutor = instrutor.nome
    qtd = len(instrutor.agendamentos)
    for ag in instrutor.agendamentos:
        db.session.delete(ag)
    db.session.delete(instrutor)
    db.session.commit()
    registrar_log(current_user.email, f"Remoção do instrutor {nome_instrutor} — {qtd} agendamento(s) cancelado(s)")
    return jsonify({'message': f'Instrutor {nome_instrutor} removido. {qtd} aula(s) cancelada(s).'}), 200

@app.route('/api/admin/planos', methods=['GET', 'POST'])
@login_required
@admin_required
def admin_planos():
    if request.method == 'GET':
        planos = Plano.query.all()
        return jsonify({'planos': [serialize_plano(p) for p in planos]}), 200

    data = request.get_json() or {}
    nome = (data.get('nome') or '').strip()
    preco = data.get('preco')
    vantagens = (data.get('vantagens') or '').strip()
    desvantagens = (data.get('desvantagens') or '').strip()

    if len(nome) < 2:
        return jsonify({'error': 'Nome do plano obrigatório.'}), 400
    if preco is None or float(preco) < 0:
        return jsonify({'error': 'Preço inválido.'}), 400
    if Plano.query.filter_by(nome=nome).first():
        return jsonify({'error': f'Já existe um plano com o nome "{nome}".'}), 400

    plano = Plano(nome=nome, preco=float(preco), vantagens=vantagens, desvantagens=desvantagens)
    db.session.add(plano)
    db.session.commit()
    registrar_log(current_user.email, f"Criação do plano {nome} — R$ {preco}")
    return jsonify({'message': 'Plano criado com sucesso!', 'plano': serialize_plano(plano)}), 201

@app.route('/api/admin/planos/<int:id>', methods=['GET', 'PUT', 'DELETE'])
@login_required
@admin_required
def admin_plano_detail(id):
    plano = db.session.get(Plano, id)
    if not plano:
        return jsonify({'error': 'Plano não encontrado.'}), 404

    if request.method == 'GET':
        return jsonify({'plano': serialize_plano(plano)}), 200

    if request.method == 'PUT':
        data = request.get_json() or {}
        nome = (data.get('nome') or '').strip()
        preco = data.get('preco')
        vantagens = (data.get('vantagens') or '').strip()
        desvantagens = (data.get('desvantagens') or '').strip()

        # NOVO: validações (iguais às do POST, só que mais seguras)
        if len(nome) < 2:
            return jsonify({'error': 'Nome do plano obrigatório.'}), 400
        try:
            preco = float(preco)
        except (TypeError, ValueError):   # pega None e textos como "abc"
            return jsonify({'error': 'Preço inválido.'}), 400
        if preco < 0:
            return jsonify({'error': 'Preço inválido.'}), 400

        existente = Plano.query.filter_by(nome=nome).first()
        if existente and existente.id != plano.id:
            return jsonify({'error': f'Já existe um plano com o nome "{nome}".'}), 400
        plano.nome = nome
        plano.preco = float(preco)
        plano.vantagens = vantagens
        plano.desvantagens = desvantagens
        db.session.commit()
        registrar_log(current_user.email, f"Edição do plano {plano.nome}")
        return jsonify({'message': f'Plano {plano.nome} atualizado com sucesso!'}), 200

    alunos_afetados = Aluno.query.filter_by(id_plano=id).all()
    qtd = len(alunos_afetados)
    for aluno in alunos_afetados:
        aluno.id_plano = None
    nome_plano = plano.nome
    db.session.delete(plano)
    db.session.commit()
    registrar_log(current_user.email, f"Remoção do plano {nome_plano} — {qtd} aluno(s) desvinculado(s)")
    return jsonify({'message': f'Plano {nome_plano} removido. {qtd} aluno(s) desvinculado(s).'}), 200
