# Sistema de Gestão de Academia (SGA) — API & Cloud Architecture

## 1. Visão Geral e Diferenciais do Projeto
### Propósito do Projeto
O **Sistema de Gestão de Academia (SGA)** é uma solução *cloud-native* desenvolvida para gerenciar alunos, matrículas, treinos e agendamentos de vagas em horários de pico[cite: 3, 4]. O projeto resolve gargalos operacionais e otimiza a ocupação do espaço através de uma infraestrutura desacoplada, resiliente e segura hospedada na AWS[cite: 1, 4, 5].

### Diferenciais Competitivos e Técnicos
* **Arquitetura Desacoplada:** Backend construído em **Python / Flask** empacotado em contêineres **Docker**, garantindo portabilidade entre desenvolvimento local e produção[cite: 1, 2, 4].
* **Segurança em Camadas (*Defense in Depth*):** Proteção perimetral na borda (**AWS WAF**)[cite: 1, 4, 5], no Load Balancer (**ALB**)[cite: 1, 4, 5] e na aplicação (**WTForms** para CSRF e **Bcrypt** para hashing de senhas)[cite: 2, 4].
* **Previsibilidade Financeira:** Infraestrutura projetada sob medida para cobrir os requisitos operacionais com custo fixado em **$80,65 USD/mês**[cite: 1, 4, 5].

---

## 2. Jornadas de Usuário e Usabilidade
### Jornadas Principais
1. **Autenticação:** O usuário envia credenciais via `POST /api/v1/auth/login`. O servidor valida e retorna um token **JWT**.
2. **Reserva de Vaga:** O aluno consulta os horários disponíveis (`GET /api/v1/slots`) e realiza o agendamento (`POST /api/v1/reservas`) enviando o token JWT no cabeçalho `Authorization: Bearer <token>`.
3. **Gestão de Treinos:** O instrutor cria e atualiza a ficha de treino do aluno (`POST /api/v1/treinos`) e acompanha a presença.

### Usabilidade e DX (Developer Experience)
* **API Semântica:** Respostas em JSON com paginação padronizada e uso rigoroso de códigos HTTP (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`).
* **Tratamento de Erros:** Mensagens explicativas padronizadas (ex: `{ "error": "BAD_REQUEST", "message": "Campo obrigatório ausente" }`).

---

## 3. System Design e Arquitetura Cloud (AWS)

### Recursos AWS Utilizados (100% Alinhados à Estimativa)
* **AWS VPC:** Rede privada virtual dividida em 3 camadas de sub-redes[cite: 2, 4].
* **Amazon EC2:** Servidor de aplicação rodando a instância `t4g.nano` (Linux, Graviton2)[cite: 1, 3, 5].
* **Amazon RDS for MySQL:** Banco de dados relacional gerenciado rodando em instância `db.t2.micro` (Single-AZ) com 20 GB de armazenamento SSD `gp2`[cite: 1, 3, 5].
* **Application Load Balancer (ALB):** Balanceador de carga na porta de entrada da rede para distribuição de tráfego de camada 7[cite: 1, 3, 5].
* **AWS WAF (Web Application Firewall):** Firewall de borda anexado ao ALB[cite: 1, 3, 5].

### Topologia de Rede (VPC)
```text
                                INTERNET
                                   │
                                   ▼
                  ┌─────────────────────────────────┐
                  │       AWS WAF (Firewall)        │[cite: 1, 4, 5]
                  └─────────────────────────────────┘
                                   │
                                   ▼
    VPC (10.0.0.0/16)              │
   ┌───────────────────────────────┼───────────────────────────────┐
   │ SUB-REDE PÚBLICA (`10.0.1.0/24`)                              │
   │ ┌───────────────────────────────────────────────────────────┐ │
   │ │            Application Load Balancer (ALB)                │ │[cite: 1, 4, 5]
   │ └───────────────────────────────────────────────────────────┘ │
   │                               │                               │
   │───────────────────────────────┼───────────────────────────────│
   │ SUB-REDE PRIVADA APLICAÇÃO (`10.0.2.0/24`)                    │
   │ ┌─────────────────────────────▼───────────────────────────┐   │
   │ │ Amazon EC2 (t4g.nano - Docker / Flask)                  │   │[cite: 1, 4, 5]
   │ └─────────────────────────────┬───────────────────────────┘   │
   │                               │                               │
   │───────────────────────────────┼───────────────────────────────│
   │ SUB-REDE PRIVADA DADOS (`10.0.3.0/24`)                        │
   │ ┌─────────────────────────────▼───────────────────────────┐   │
   │ │ Amazon RDS for MySQL (db.t2.micro - Single-AZ)           │   │[cite: 1, 4, 5]
   │ └─────────────────────────────────────────────────────────┘   │
   └───────────────────────────────────────────────────────────────┘
```
---

## 4. Segurança e Gestão de Acessos (IAM)
### Estrutura de Roles e Policies
* **`EC2-App-Role`:** Anexada ao servidor EC2. Permite apenas permissões de leitura do registro de contêineres (`AmazonEC2ContainerRegistryReadOnly`) para puxar imagens Docker do ECR.
* **`GitHub-Actions-Role`:** Utiliza autenticação federada via OIDC (OpenID Connect) para que o CI/CD atualize a aplicação sem armazenar chaves de acesso estáticas no repositório.

### Segurança de Dados
* **Em Trânsito:** Criptografia via TLS/HTTPS gerenciada no ALB[cite: 2, 4].
* **Em Repouso:** Criptografia AES-256 habilitada nos volumes do RDS e discos do EC2 via **AWS KMS**.

---

## 5. Plano de Escalonamento (Auto Scaling)
### Estratégia de Redimensionamento
* **Fase Inicial / Validação (Scale Up):** Ajuste manual de recursos do EC2 (`t4g.nano` para `t3.micro` / `t3.small`) caso haja gargalos de memória[cite: 1, 2, 3, 5].
* **Fase de Produção (Scale Out):**
  * **Configuração:** Limite de 1 a 3 instâncias EC2 rodando em paralelo via Auto Scaling Group[cite: 2, 3].
  * **Métrica de Disparo:** Adicionar 1 nova instância quando o consumo médio de CPU atingir **80%**.
  * **Proteção Financeira:** Teto máximo fixado em 3 instâncias para evitar estouro do orçamento planejado[cite: 2, 3].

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
| *_table_args_* | UniqueConstraint | `_instrutor_slot_uc` (`id_instrutor`, `slot`) | Impede que um instrutor tenha o mesmo slot duplicado |

---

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

## 7. Design de Software (UML Descritivo)

### Visão Geral da Arquitetura do Servidor (Amazon EC2)
* **Ambiente de Hospedagem:** A aplicação executa dentro de uma instância **Amazon EC2 (`t3.micro` / `t2.micro`)**[cite: 1, 2].
* **Isolamento via Docker:** A API em **Python / Flask** é empacotada em um contêiner **Docker**[cite: 2].
* **Camada Interna de Aplicação:**
  * **WTForms:** Gerencia a segurança interna e a validação de formulários de entrada (proteção nativa e gratuita contra ataques CSRF)[cite: 2].
  * **SQLAlchemy:** Atua como ORM para mapear objetos Python e executar *ORM Queries* de forma parametrizada[cite: 2].
* **Conectividade:** A API dentro do contêiner realiza chamadas para o **Amazon RDS (MySQL)** configurado em Zona Única (*Single-AZ* com 20 GB SSD `gp2`)[cite: 1, 2].

---

### Diagramas de Sequência e Fluxo de Requisições

#### Fluxo 1: Inspeção de Tráfego e Bloqueio na Borda (AWS WAF)
1. `User` envia uma requisição HTTP/HTTPS pela `Internet` em direção ao sistema.
2. A requisição atinge a borda no **Amazon WAF**[cite: 2].
3. **Avaliação das Regras do WAF:**
   * **Se for tráfego malicioso (SQLi / DDoS):** O WAF bloqueia o acesso imediatamente (`WAF Block SQLi / DDoS`)[cite: 2].
   * **Se for tráfego limpo (`Clean Traffic`):** A requisição é liberada para prosseguir na rede[cite: 2].

#### Fluxo 2: Processamento e Roteamento de Requisição Válida
1. O tráfego limpo liberado pelo WAF é entregue ao **Application Load Balancer (ALB)**[cite: 2].
2. O **ALB** roteia a conexão para a instância **Amazon EC2**[cite: 2].
3. Dentro do **EC2**, o contêiner **Docker** recebe o tráfego e repassa para a **Python / Flask API**[cite: 2].
4. O **WTForms** valida os campos da requisição e garante a proteção CSRF[cite: 2].
5. O **SQLAlchemy ORM** monta e executa as consultas SQL[cite: 2].
6. A chamada é finalizada com a leitura/escrita no banco de dados **Amazon RDS for MySQL** em sub-rede privada[cite: 2].
```
---
```
## 8. Design e Documentação da API REST
* **Versionamento:** Prefixo `/api/v1/` em todas as rotas[cite: 4].
* **Rotas Principais:**
  * `POST /api/v1/auth/login` — Autenticação de usuários.
  * `GET /api/v1/slots` — Consulta de vagas disponíveis (Protegida por JWT).
  * `POST /api/v1/reservas` — Criação de agendamentos (Protegida por JWT).
  * `DELETE /api/v1/reservas/<id>` — Cancelamento de reservas (Protegida por JWT).
* **Documentação:** Swagger UI integrado ao Flask via `flasgger` e disponível no endpoint `/api/v1/docs`[cite: 4].

---

## 9. Estratégia de Testes (QA)
* **Testes Unitários:** Desenvolvidos com `pytest` e `unittest.mock` para validar regras de negócio, criptografia de senhas e geração de tokens sem conectar ao banco de dados[cite: 4].
* **Testes de Integração:** Executados contra um banco MySQL rodando em contêiner Docker para testar rotas e validações do SQLAlchemy[cite: 4].
* **Testes E2E:** Suíte automatizada simulando requisições completas da API HTTP[cite: 4].

---

## 10. DevOps, CI/CD e Infraestrutura como Código
* **Terraform:** Toda a infraestrutura na AWS (VPC, Subnets, ALB, WAF, EC2, RDS) é declarada em scripts `.tf`[cite: 4].
* **Docker:** Multi-stage `Dockerfile` para gerar imagens otimizadas e leves da aplicação Flask[cite: 4].
* **AWS ECR & GitHub Secrets:** Pipeline no GitHub Actions constrói a imagem, envia para o ECR usando credenciais mantidas em segredo e realiza o deploy no servidor EC2[cite: 4].

---

## 11. Detalhamento de Custos (AWS Pricing Calculator)

A tabela abaixo reproduz **exatamente** a estimativa detalhada exportada da **Calculadora de Preços da AWS** para a região `US East (N. Virginia)`[cite: 1, 5]:

| Serviço AWS | Grupo / Região | Descrição da Configuração no Calculator | Custo Inicial | Custo Mensal (USD) |
| :--- | :--- | :--- | :--- | :--- |
| **Amazon RDS for MySQL** | US East (N. Virginia) | `db.t2.micro`, 20 GB SSD (`gp2`), 1 Nó, Single-AZ, Modelo OnDemand (100% Utilized / 730h)[cite: 1, 5] | $0,00 USD[cite: 1, 5] | **$54,86 USD**[cite: 1, 5] |
| **Elastic Load Balancing (ALB)** | US East (N. Virginia) | 1 Application Load Balancer[cite: 1, 5] | $0,00 USD[cite: 1, 5] | **$16,66 USD**[cite: 1, 5] |
| **AWS Web Application Firewall (WAF)** | US East (N. Virginia) | 1 Web ACL, 2 regras personalizadas por ACL (sem grupos gerenciados extras)[cite: 1, 5] | $0,00 USD[cite: 1, 5] | **$7,60 USD**[cite: 1, 5] |
| **Amazon EC2** | US East (N. Virginia) | Linux, Instância `t4g.nano` (Consistent, 1 instância), Compute Savings Plans 3yr No Upfront, DT Entrada/Saída: 0 TB[cite: 1, 5] | $0,00 USD[cite: 1, 5] | **$1,53 USD**[cite: 1, 5] |
| **TOTAL GERAL** | **US East (N. Virginia)** | **Resumo da Estimativa (Modelo Sob Demanda / Pay-as-you-go)**[cite: 1, 5] | **$0,00 USD**[cite: 1, 5] | **$80,65 USD / mês**[cite: 1, 5] |

### Resumo Financeiro da Infraestrutura
* **Custo Inicial Total (Upfront):** $0,00 USD[cite: 1, 5]
* **Custo Mensal Estimado:** $80,65 USD[cite: 1, 5]
* **Custo Anual Estimado (12 Meses):** $967,80 USD[cite: 1, 5]
