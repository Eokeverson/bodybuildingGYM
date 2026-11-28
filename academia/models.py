from academia import db, login_manager
from flask_login import UserMixin
from datetime import datetime

@login_manager.user_loader
def load_user(user_id):
    tipo, id_usuario = user_id.split(":")
    if tipo == "aluno":
        return db.session.get(Aluno, int(id_usuario))
    if tipo == "instrutor":
        return db.session.get(Instrutor, int(id_usuario))
    return None
class Pessoa(db.Model, UserMixin):
    __abstract__ = True
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String, nullable=True)
    email = db.Column(db.String, nullable=True)
    senha = db.Column(db.String, nullable=True)
    telefone = db.Column(db.String, nullable=True)
    is_admin = db.Column(
        db.Boolean,
        default=False,
        nullable=False
    )
    def get_tipo(self):
        return "Usuário"
    def get_dashboard_url(self):
        return "/"
class Aluno(Pessoa):
    __tablename__ = 'aluno'
    id_plano = db.Column(db.Integer, db.ForeignKey('plano.id'), nullable=True)
    id_instrutor = db.Column(db.Integer, db.ForeignKey('instrutor.id'), nullable=True)
    agendamento = db.relationship('Agenda', backref='aluno', uselist=False, lazy=True)
    def get_id(self):
        return f"aluno:{self.id}"
    def get_tipo(self):
        return "Aluno"
    def get_dashboard_url(self):
        return "/aluno/dashboard"
class Instrutor(Pessoa):
    __tablename__ = 'instrutor'
    agendamentos = db.relationship('Agenda', backref='instrutor', lazy=True)
    def get_id(self):
        return f"instrutor:{self.id}"
    def get_tipo(self):
        return "Administrador" if self.is_admin else "Instrutor"
    def get_dashboard_url(self):
        return "/admin" if self.is_admin else "/instrutor/dashboard"
    def slots_disponiveis(self):
        """
        Retorna uma lista com os números dos slots (de 1 a 6) 
        que ainda estão livres para este instrutor.
        """
        todos_slots = [1, 2, 3, 4, 5, 6]
        slots_ocupados = []
        # 1. Descobre quais slots já foram agendados com ele
        for agenda in self.agendamentos:
            slots_ocupados.append(agenda.slot)
        slots_livres = []
        # 2. Guarda apenas os slots que não apareceram na lista de ocupados
        for slot in todos_slots:
            if slot not in slots_ocupados:
                slots_livres.append(slot)
        return slots_livres
    def get_id(self):
        return f"instrutor:{self.id}"
class Plano(db.Model):
    __tablename__ = 'plano'
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String, nullable=True)
    preco = db.Column(db.Integer, nullable=True)
    vantagens = db.Column(db.String, nullable=True)
    desvantagens = db.Column(db.String, nullable=True)

class Agenda(db.Model):
    __tablename__ = 'agenda'
    id = db.Column(db.Integer, primary_key=True)
    id_aluno = db.Column(db.Integer, db.ForeignKey('aluno.id'), unique=True, nullable=False)
    id_instrutor = db.Column(db.Integer, db.ForeignKey('instrutor.id'), nullable=False)
    slot = db.Column(db.Integer, nullable=False)
    data_contratacao = db.Column(db.DateTime, default=datetime.utcnow)
    # SEGURANÇA NO BANCO: Impede que o mesmo instrutor tenha o mesmo slot duas vezes
    __table_args__ = (db.UniqueConstraint('id_instrutor', 'slot', name='_instrutor_slot_uc'),)

    def obter_horario_formatado(self):
        """Transforma o número do slot em texto para exibir na tela (View)"""
        horarios = {
            1: "08:00 às 10:00",
            2: "10:00 às 12:00",
            3: "13:00 às 15:00",
            4: "15:00 às 17:00",
            5: "17:00 às 19:00",
            6: "19:00 às 21:00"
        }
        return horarios.get(self.slot, "Horário Inválido")