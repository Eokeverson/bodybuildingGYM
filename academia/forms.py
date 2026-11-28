import re
from flask_wtf import FlaskForm
from wtforms import StringField, SubmitField, PasswordField, FloatField, TextAreaField, SelectField
from wtforms.validators import DataRequired, Email, EqualTo, ValidationError, Length, NumberRange
from academia import db, bcrypt
from academia.models import Aluno, Instrutor, Plano, Agenda


class CadastroUsuarioForm(FlaskForm):
    nome = StringField('Nome', validators=[DataRequired(), Length(min=2, max=50)])
    email = StringField('E-mail', validators=[DataRequired(), Email()])
    senha = PasswordField('Senha', validators=[DataRequired(), Length(min=8, message='A senha deve ter no mínimo 8 caracteres.')])
    confirmacao_senha = PasswordField('Confirmar Senha', validators=[DataRequired(), EqualTo('senha', message='As senhas não coincidem.')])
    telefone = StringField('Telefone', validators=[DataRequired()])
    btnSubmit = SubmitField('Cadastrar')
    # Validação customizada de senha — WTForms chama automaticamente
    def validate_senha(self, senha):
        erros = []

        if not re.search(r'[A-Z]', senha.data):
            erros.append('pelo menos uma letra maiúscula')

        if not re.search(r'[0-9]', senha.data):
            erros.append('pelo menos um número')

        if erros:
            raise ValidationError(f'A senha precisa ter: {", ".join(erros)}.')
    def validate_email(self, email):
        aluno = Aluno.query.filter_by(email=email.data).first()
        instrutor = Instrutor.query.filter_by(email=email.data).first()
        if aluno or instrutor:
            raise ValidationError('Este e-mail já está cadastrado.')

# AlunoForm herda tudo de CadastroUsuarioForm
class AlunoForm(CadastroUsuarioForm):
    def save(self):
        senha = bcrypt.generate_password_hash(self.senha.data.encode('utf-8'))
        user = Aluno(
            nome=self.nome.data,
            email=self.email.data,
            telefone=self.telefone.data,
            senha=senha
        )
        db.session.add(user)
        db.session.commit()
        return user

# InstrutorForm também herda tudo, mudando apenas o modelo final
class InstrutorForm(CadastroUsuarioForm):
    def save(self):
        senha = bcrypt.generate_password_hash(self.senha.data.encode('utf-8'))
        user = Instrutor(
            nome=self.nome.data,
            email=self.email.data,
            telefone=self.telefone.data,
            senha=senha
        )
        db.session.add(user)
        db.session.commit()
        return user
    
class PlanoForm(FlaskForm):
    nome = StringField('Nome do Plano', validators=[DataRequired(), Length(min=2, max=50)])
    preco = FloatField('Preço (R$)', validators=[DataRequired(), NumberRange(min=0, message='O preço não pode ser negativo.')])
    vantagens = TextAreaField('Vantagens', validators=[DataRequired(), Length(max=500)])
    desvantagens = TextAreaField('Desvantagens', validators=[Length(max=500)])
    btnSubmit = SubmitField('Salvar Plano')
    def save(self):
        plano = Plano(
            nome=self.nome.data,
            preco=self.preco.data,
            vantagens=self.vantagens.data,
            desvantagens=self.desvantagens.data
        )
        db.session.add(plano)
        db.session.commit()
        return plano
    
class AgendamentoForm(FlaskForm):
    id_instrutor = SelectField('Instrutor', coerce=int, validators=[DataRequired()])
    slot = SelectField('Horário', coerce=int, validators=[DataRequired()])
    btnSubmit = SubmitField('Agendar')

    def save(self, aluno):
        agendamento = Agenda(
            id_aluno=aluno.id,
            id_instrutor=self.id_instrutor.data,
            slot=self.slot.data
        )
        db.session.add(agendamento)
        db.session.commit()
        return agendamento
    
class LoginForm(FlaskForm):
    email = StringField('E-mail', validators=[DataRequired(), Email()])
    senha = PasswordField('Senha', validators=[DataRequired()])
    btnSubmit = SubmitField('Entrar')

    def validate_login(self, model):
        user = model.query.filter_by(email=self.email.data).first()
        if not user:
            return None, 'E-mail não encontrado.'
        if not bcrypt.check_password_hash(user.senha, self.senha.data):
            return None, 'Senha incorreta.'
        return user, None


class LoginAlunoForm(LoginForm):
    btnSubmit = SubmitField('Entrar como Aluno')

    def validate_login(self):
        return super().validate_login(Aluno)


class LoginInstrutorForm(LoginForm):
    btnSubmit = SubmitField('Entrar como Instrutor')

    def validate_login(self):
        return super().validate_login(Instrutor)

class EditarUsuarioForm(FlaskForm):
    nome = StringField('Nome', validators=[DataRequired(), Length(min=2, max=50)])
    email = StringField('E-mail', validators=[DataRequired(), Email()])
    telefone = StringField('Telefone', validators=[DataRequired()])
    btnSubmit = SubmitField('Salvar Alterações')
 
    def __init__(self, usuario_atual, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.usuario_atual = usuario_atual  # guarda o usuário sendo editado
 
    def validate_email(self, email):
        # Só valida duplicata se o email foi alterado
        if email.data != self.usuario_atual.email:
            aluno = Aluno.query.filter_by(email=email.data).first()
            instrutor = Instrutor.query.filter_by(email=email.data).first()
            if aluno or instrutor:
                raise ValidationError('Este e-mail já está cadastrado.')

class EditarPlanoForm(FlaskForm):
    nome = StringField('Nome do Plano', validators=[DataRequired(), Length(min=2, max=50)])
    preco = FloatField('Preço (R$)', validators=[DataRequired(), NumberRange(min=0, message='O preço não pode ser negativo.')])
    vantagens = TextAreaField('Vantagens', validators=[DataRequired(), Length(max=500)])
    desvantagens = TextAreaField('Desvantagens', validators=[Length(max=500)])
    btnSubmit = SubmitField('Salvar Alterações')