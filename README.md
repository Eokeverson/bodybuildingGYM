# Sistema de Gestão de Academia (SGA — IronFit) — API & Cloud Architecture

## 1. Visão Geral e Diferenciais do Projeto

### Propósito do Projeto
O **Sistema de Gestão de Academia (SGA — IronFit)** é uma aplicação web *cloud-native* desenvolvida para gerenciar alunos, planos, instrutores e agendamentos de horários em academias. O projeto resolve gargalos operacionais de controle de vagas e fichas de treino através de uma infraestrutura desacoplada, escalável e segura hospedada na AWS.

### Diferenciais Competitivos e Técnicos
* **Arquitetura Desacoplada:** Frontend em **Angular** e backend em **Python / Flask** empacotados em contêineres **Docker**, garantindo portabilidade entre o ambiente local e a nuvem.
* **Segurança em Camadas (*Defense in Depth*):** Proteção perimetral na borda (**AWS WAF**), isolamento de rede via **Security Groups** entre Load Balancer (**ALB**), **EC2** e **RDS**, além de proteção na aplicação (**WTForms** para CSRF, **Flask-Login** para controle de sessão e **Bcrypt** para hashing de senhas).
* **Alta Disponibilidade e Escalabilidade:** Distribuição de tráfego com **Application Load Balancer** e **Auto Scaling Group** com substituição automatizada de instâncias (*Instance Refresh*) via CI/CD.

---

## 2. Jornadas de Usuário e Usabilidade

### Jornadas Principais
1. **Autenticação e Controle de Sessão:** O usuário autentica suas credenciais e o servidor valida o hash da senha com **Bcrypt**, estabelecendo uma sessão segura gerenciada pelo **Flask-Login** com perfis distintos para alunos, instrutores e administradores.
2. **Reserva de Vaga (Agenda):** O aluno consulta os horários disponíveis (`slots` de 1 a 6 por instrutor) e realiza o agendamento, respeitando a restrição de unicidade por horário e instrutor.
3. **Gestão de Planos e Cadastros:** O administrador gerencia planos de mensalidade, instrutores e vínculos dos alunos na base relacional.

### Usabilidade e DX (Developer Experience)
* **Padronização HTTP e Respostas Semânticas:** Uso consistente de códigos de status HTTP (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`) e respostas JSON estruturadas nos endpoints REST.
* **Tratamento de Erros e Validação:** Validação de formulários e payloads via **WTForms** com mensagens explicativas padronizadas (ex.: `{ "error": "BAD_REQUEST", "message": "Campo obrigatório ausente" }`).

---

## 3. System Design e Arquitetura Cloud (AWS)

### Recursos AWS Utilizados (Região: `us-east-2` — US East Ohio)
* **Amazon Route 53:** Serviço de DNS autoritativo (*Public Hosted Zone*) configurado com registro `A` (Alias) apontando para o Application Load Balancer.
* **AWS WAF (Web Application Firewall):** Firewall de borda (`ironfit-waf`) anexado ao ALB para filtragem de tráfego malicioso.
* **Application Load Balancer (ALB):** Balanceador de carga de camada 7 (`ironfit-alb`) distribuindo requisições HTTP para o Target Group (`ironfit-tg`).
* **Amazon EC2 & Auto Scaling Group (`ironfit-asg`):** Grupo de escalonamento automático baseado em Launch Template (`ironfit-lt`) executando instâncias Linux (`t2.micro` / `t3.micro`) com os contêineres Docker da aplicação.
* **Amazon ECR:** Registro privado de contêineres armazenando as imagens versionadas do backend e do frontend.
* **Amazon RDS for MySQL:** Banco de dados relacional gerenciado rodando MySQL 8.0 (`db.t2.micro` / `db.t3.micro`, Single-AZ, 20 GB SSD `gp2`) isolado na camada de dados.

### Topologia de Rede e Fluxo de Tráfego
```text
                              INTERNET
                                 │
                                 ▼
                ┌─────────────────────────────────┐
                │     Amazon Route 53 (DNS)       │
                │      Registro A (Alias ALB)     │
                └────────────────┬────────────────┘
                                 │
                                 ▼
                ┌─────────────────────────────────┐
                │   AWS WAF (ironfit-waf / ACL)   │
                └────────────────┬────────────────┘
                                 │
   VPC (10.0.0.0/16)             ▼
  ┌──────────────────────────────────────────────────────────────┐
  │ Camada Pública                                               │
  │ ┌──────────────────────────────────────────────────────────┐ │
  │ │          Application Load Balancer (ironfit-alb)         │ │
  │ └────────────────────────────┬─────────────────────────────┘ │
  ├──────────────────────────────┼───────────────────────────────┤
  │ Camada de Aplicação (Auto Scaling Group: ironfit-asg)        │
  │ ┌────────────────────────────▼─────────────────────────────┐ │
  │ │     Amazon EC2 (t2.micro / t3.micro — Docker Compose)    │ │
  │ └────────────────────────────┬─────────────────────────────┘ │
  ├──────────────────────────────┼───────────────────────────────┤
  │ Camada de Dados                                              │
  │ ┌────────────────────────────▼─────────────────────────────┐ │
  │ │     Amazon RDS for MySQL (db.t2.micro — Single-AZ)       │ │
  │ └──────────────────────────────────────────────────────────┘ │
  └──────────────────────────────────────────────────────────────┘
```

### Conectividade e Security Groups
* **`ironfit-alb-sg` (Application Load Balancer):**
  * **Inbound:** Porta `80` (HTTP) aberta para a Internet (`0.0.0.0/0`).
  * **Outbound:** Tráfego liberado para a porta `80` do `ec2-academia-sg`.
* **`ec2-academia-sg` (Instâncias EC2 — Aplicação Docker):**
  * **Inbound:** Porta `80` (HTTP) permitida **exclusivamente** a partir do Security Group `ironfit-alb-sg` (bloqueando acesso direto por IP público na camada web) e porta `22` (SSH) para administração.
  * **Outbound:** Porta `3306` liberada para o Security Group do RDS e saída HTTPS (`443`) para pull de imagens no Amazon ECR.
* **`rds-academia-sg` (Amazon RDS MySQL):**
  * **Inbound:** Porta `3306` (MySQL) permitida **exclusivamente** a partir do Security Group `ec2-academia-sg`.
  * **Outbound:** Sem acesso público (isolado da Internet).

### Segurança de Borda (AWS WAF)
* Anexado diretamente ao **`ironfit-alb`**.
* Configurado com a Web ACL **`ironfit-waf`** utilizando **3 grupos de regras gerenciadas gratuitas da AWS (*AWS Managed Rule Groups*)**:
  1. **Core rule set (CRS):** Proteção contra vulnerabilidades gerais da web (OWASP Top 10, XSS, LFI).
  2. **SQL database:** Bloqueio ativo de tentativas de injeção de SQL (*SQL Injection*) em parâmetros de URL e corpo das requisições.
  3. **Known bad inputs:** Bloqueio de padrões e payloads maliciosos amplamente conhecidos.

---

## 4. Segurança e Gestão de Acessos (IAM)

### Estrutura de Roles e Policies
* **`EC2-App-Role`:** Anexada às instâncias do Auto Scaling Group via *Instance Profile*. Concede permissão de leitura ao registro de contêineres (`AmazonEC2ContainerRegistryReadOnly`) para autenticar e baixar imagens Docker do Amazon ECR sem credenciais fixas na máquina.
* **`GitHub-Actions-Role`:** Utiliza autenticação federada via **OIDC (OpenID Connect)** para que o pipeline do GitHub Actions publique imagens no ECR e dispare o *Instance Refresh* no Auto Scaling Group sem armazenar chaves estáticas (`AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`) no repositório.

### Segurança de Dados
* **Em Trânsito:** Comunicação controlada na borda pelo AWS WAF e roteada pelo ALB (`ironfit-alb`), com conexões restritas entre camadas via Security Groups referenciados por ID.
* **Em Repouso:** Criptografia habilitada nos volumes de armazenamento do Amazon RDS e volumes EBS das instâncias EC2.

---

## 5. Plano de Escalonamento (Auto Scaling)

### Estratégia de Redimensionamento (`ironfit-asg`)
* **Padronização via Launch Template (`ironfit-lt`):** Define a AMI base configurada com Docker, o tipo de instância (`t2.micro` / `t3.micro`), o Security Group (`ec2-academia-sg`), a IAM Role (`EC2-App-Role`) e o script de *User Data* que realiza login no ECR e inicia os contêineres automaticamente no boot.
* **Escalonamento Horizontal (*Scale Out*):**
  * **Capacidade:** Mínimo de `1`, desejado de `1` e máximo de `3` instâncias EC2 gerenciadas pelo Auto Scaling Group.
  * **Métrica de Disparo:** Política de rastreamento de destino (*Target Tracking*) adicionando novas instâncias quando o consumo médio de CPU ultrapassar **80%**.
  * **Proteção Financeira:** Teto máximo fixado em 3 instâncias para evitar custos imprevistos.

---

## 6. Estrutura de Banco de Dados (SQLAlchemy)

### Dicionário de Dados

#### Tabela: `aluno` (Herda da classe abstrata `Pessoa`)
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Auto Increment | Identificador único do aluno |
| `nome` | String | Nullable | Nome completo do aluno |
| `email` | String | Nullable | Endereço de e-mail |
| `senha` | String | Nullable | Hash da senha de acesso |
| `telefone` | String | Nullable | Telefone de contato |
| `is_admin` | Boolean | NOT NULL, Default `False` | Flag de privilégios administrativos |
| `id_plano` | Integer | Foreign Key (`plano.id`), Nullable | Plano associado ao aluno |
| `id_instrutor` | Integer | Foreign Key (`instrutor.id`), Nullable | Instrutor vinculado ao aluno |

#### Tabela: `instrutor` (Herda da classe abstrata `Pessoa`)
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Auto Increment | Identificador único do instrutor |
| `nome` | String | Nullable | Nome do instrutor |
| `email` | String | Nullable | Endereço de e-mail |
| `senha` | String | Nullable | Hash da senha de acesso |
| `telefone` | String | Nullable | Telefone de contato |
| `is_admin` | Boolean | NOT NULL, Default `False` | Flag de privilégios administrativos |

#### Tabela: `plano`
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Auto Increment | Identificador único do plano |
| `nome` | String | Nullable | Nome/identificação do plano |
| `preco` | Integer | Nullable | Preço da mensalidade do plano |
| `vantagens` | String | Nullable | Lista de vantagens do plano |
| `desvantagens` | String | Nullable | Limitações ou restrições do plano |

#### Tabela: `agenda`
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Auto Increment | Identificador do agendamento |
| `id_aluno` | Integer | Foreign Key (`aluno.id`), Unique, NOT NULL | Aluno vinculado (Relação 1:1) |
| `id_instrutor` | Integer | Foreign Key (`instrutor.id`), NOT NULL | Instrutor responsável |
| `slot` | Integer | NOT NULL | Número do slot do horário (1 a 6) |
| `data_contratacao` | DateTime | Default `datetime.utcnow` | Data/hora em que a reserva foi criada |
| `__table_args__` | UniqueConstraint | `_instrutor_slot_uc` (`id_instrutor`, `slot`) | Impede que um instrutor tenha o mesmo slot duplicado |

### Mapeamento ORM (SQLAlchemy)

```python
from academia import db
from flask_login import UserMixin
from datetime import datetime


class Pessoa(db.Model, UserMixin):
    __abstract__ = True

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String, nullable=True)
    email = db.Column(db.String, nullable=True)
    senha = db.Column(db.String, nullable=True)
    telefone = db.Column(db.String, nullable=True)
    is_admin = db.Column(db.Boolean, default=False, nullable=False)


class Aluno(Pessoa):
    __tablename__ = 'aluno'

    id_plano = db.Column(db.Integer, db.ForeignKey('plano.id'), nullable=True)
    id_instrutor = db.Column(db.Integer, db.ForeignKey('instrutor.id'), nullable=True)

    agendamento = db.relationship('Agenda', backref='aluno', uselist=False, lazy=True)


class Instrutor(Pessoa):
    __tablename__ = 'instrutor'

    agendamentos = db.relationship('Agenda', backref='instrutor', lazy=True)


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

    __table_args__ = (
        db.UniqueConstraint('id_instrutor', 'slot', name='_instrutor_slot_uc'),
    )
```

---

## 7. Design de Software e Fluxo de Requisições

### Visão Geral da Arquitetura da Aplicação
* **Ambiente de Hospedagem:** Contêineres **Docker** orquestrados via **Docker Compose** em instâncias **Amazon EC2 (`t2.micro` / `t3.micro`)**.
* **Camada de Aplicação:**
  * **WTForms:** Validação de entrada e proteção nativa contra ataques CSRF.
  * **Flask-Login & Flask-Bcrypt:** Controle de sessão autenticada e armazenamento seguro de senhas com hash.
  * **SQLAlchemy:** Mapeamento objeto-relacional (ORM) e execução parametrizada de consultas no **Amazon RDS (MySQL)**.

### Diagramas de Sequência e Fluxo de Requisições

#### Fluxo 1: Resolução DNS e Inspeção na Borda (Route 53 + AWS WAF)
1. `User` resolve o domínio no **Amazon Route 53** (registro `A` Alias) e envia uma requisição HTTP em direção ao `ironfit-alb`.
2. A requisição é inspecionada antes do encaminhamento pelo **AWS WAF (`ironfit-waf`)**.
3. **Avaliação das Regras Gerenciadas:**
   * **Tráfego malicioso (SQLi / XSS / Bad Inputs):** O WAF bloqueia a requisição na borda retornando `403 Forbidden`.
   * **Tráfego legítimo:** A requisição é encaminhada ao Application Load Balancer.

#### Fluxo 2: Processamento e Roteamento de Requisição Válida
1. O **Application Load Balancer (`ironfit-alb`)** encaminha a requisição para uma instância saudável (`Healthy`) no Target Group (`ironfit-tg`).
2. Na instância **Amazon EC2**, os contêineres Docker atendem o frontend Angular e a API **Python / Flask**.
3. O **WTForms** valida os dados recebidos e o **SQLAlchemy ORM** executa a leitura/escrita no **Amazon RDS for MySQL**.

---

## 8. Estimativa de Custos (AWS Pricing Calculator)

A tabela abaixo apresenta a estimativa de referência da infraestrutura na **Calculadora de Preços da AWS** (região `US East (Ohio) — us-east-2`):

| Serviço AWS | Região | Descrição da Configuração | Custo Inicial | Custo Mensal (USD) |
| :--- | :--- | :--- | :--- | :--- |
| **Amazon RDS for MySQL** | US East (Ohio) | `db.t2.micro`, 20 GB SSD (`gp2`), 1 Nó, Single-AZ, On-Demand (730h/mês) | $0,00 USD | **$54,86 USD** |
| **Elastic Load Balancing (ALB)** | US East (Ohio) | 1 Application Load Balancer | $0,00 USD | **$16,66 USD** |
| **AWS Web Application Firewall (WAF)** | US East (Ohio) | 1 Web ACL (`ironfit-waf`) com 3 AWS Managed Rule Groups gratuitos | $0,00 USD | **$8,00 USD** |
| **Amazon EC2 (Auto Scaling)** | US East (Ohio) | Linux, Instância `t2.micro` / `t3.micro` (1 instância base), On-Demand | $0,00 USD | **$8,47 USD** |
| **Amazon Route 53** | Global | 1 Public Hosted Zone (`ironfit.com.br`) + consultas Alias gratuitas | $0,00 USD | **$0,50 USD** |
| **TOTAL ESTIMADO** | **US East (Ohio)** | **Estimativa Mensal Completa (Fora do Free Tier)** | **$0,00 USD** | **$88,49 USD / mês** |

> **Nota sobre Free Tier:** Em contas elegíveis ao **AWS Free Tier**, os custos de **Amazon EC2** (`t2.micro` / `t3.micro` até 750h/mês) e **Amazon RDS** (`db.t2.micro` / `db.t3.micro` até 750h/mês e 20 GB SSD) são cobertos pela franquia gratuita durante os 12 primeiros meses, restando apenas os recursos cobrados sob demanda (ALB, WAF e Hosted Zone do Route 53).

---

## 9. DevOps, CI/CD e Execução

### 1. Contêinerização (Docker & Docker Compose)
* **Padronização de Ambiente:** Tanto o backend **Python / Flask** quanto o frontend **Angular** são empacotados em imagens Docker, garantindo comportamento idêntico entre desenvolvimento local e produção.
* **Orquestração:** O `docker-compose.yml` coordena a inicialização dos serviços e a injeção das variáveis de conexão com o banco de dados MySQL.

### 2. Registro e Versionamento de Imagens (AWS ECR)
* **Amazon Elastic Container Registry (ECR):** Repositório privado que armazena as imagens Docker do backend (`sga-backend`) e do frontend (`sga-frontend`).
* **Estratégia de Tagging:** As imagens publicadas pelo pipeline recebem a tag **`latest`** para consumo imediato pelas instâncias do Auto Scaling Group.

### 3. Pipeline de Integração e Entrega Contínua (GitHub Actions)
O fluxo em `.github/workflows/deploy.yml` é acionado automaticamente a cada `push` na branch `main`:

1. **Autenticação Segura via OIDC:** Obtém credenciais temporárias na AWS assumindo a role `GitHub-Actions-Role`, eliminando chaves estáticas no GitHub.
2. **Build & Push para o ECR:** Constrói as imagens Docker atualizadas do backend e do frontend e realiza o `push` para o Amazon ECR.
3. **Atualização Automatizada (`Instance Refresh`):** Dispara o comando `aws autoscaling start-instance-refresh` no `ironfit-asg`, substituindo gradualmente as instâncias antigas por novas instâncias já inicializadas com as imagens mais recentes do ECR sem indisponibilidade.

### 4. Gestão Segura de Secrets
* Credenciais sensíveis (`SECRET_KEY`, string de conexão do MySQL RDS e parâmetros de ambiente) são gerenciadas fora do controle de versão via variáveis de ambiente e **GitHub Secrets**, nunca sendo expostas no código-fonte.

### 5. Como Executar Localmente
1. Clone o repositório e acesse o diretório do projeto:
   ```bash
   git clone https://github.com/Eokeverson/bodybuildingGYM.git
   cd bodybuildingGYM
   ```
2. Configure o arquivo `.env` na raiz com as variáveis da aplicação e do banco de dados (`SECRET_KEY`, `DATABASE_URL`).
3. Suba os contêineres com Docker Compose:
   ```bash
   docker compose up --build -d
   ```
4. Acesse a aplicação no navegador em `http://localhost`.

---

## 10. Diagrama de Arquitetura

* **Documento do Diagrama:** [Visualizar Diagrama da Arquitetura AWS](https://docs.google.com/document/d/1ieg-9zm0ciKSQS6XEW6-9CeDwSGB5g31_KxOqqNfR3w/view?usp=sharing)