import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-cadastro',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['../../assets/css/cadastro.css'],
  template: `
    <section class="auth-section">
      <div class="container">
        <div class="auth-card">
          <div class="auth-logo">IRON<span>FIT</span></div>
          <h1 class="auth-title">CRIAR CONTA</h1>
          <p class="auth-subtitle">Preencha os dados e comece sua jornada</p>

          <div class="tipo-toggle">
            <a routerLink="/cadastro/aluno" [class.active]="tipo === 'aluno'">Aluno</a>
            <a routerLink="/cadastro/instrutor" [class.active]="tipo === 'instrutor'">Instrutor</a>
          </div>

          <form (ngSubmit)="cadastrar()">
            <div class="fields-grid">
              <div class="field field-full">
                <label>Nome</label>
                <input type="text" [(ngModel)]="nome" name="nome" placeholder="João" required>
              </div>
              <div class="field field-full">
                <label>E-mail</label>
                <input type="email" [(ngModel)]="email" name="email" placeholder="seu@email.com" required>
              </div>
              <div class="field field-full">
                <label>Telefone</label>
                <input type="text" [(ngModel)]="telefone" name="telefone" placeholder="(71) 99999-9999" required>
              </div>
              <div class="field">
                <label>Senha</label>
                <input type="password" [(ngModel)]="senha" name="senha" placeholder="••••••••" required>
                <div class="senha-hint">Mínimo 8 caracteres, 1 maiúscula e 1 número</div>
              </div>
              <div class="field">
                <label>Confirmar Senha</label>
                <input type="password" [(ngModel)]="confirmacao_senha" name="confirmacao_senha" placeholder="••••••••" required>
              </div>
            </div>

            <div class="field-error" *ngIf="erro" style="margin-top: 12px;">{{ erro }}</div>
            <button type="submit" class="btn-submit" [disabled]="loading">
              {{ loading ? 'Cadastrando...' : 'Cadastrar' }}
            </button>
          </form>

          <div class="auth-footer">
            Já tem conta?
            <a [routerLink]="tipo === 'aluno' ? '/login/aluno' : '/login/instrutor'">
              Fazer login
            </a>
          </div>
        </div>
      </div>
    </section>
  `
})
export class CadastroComponent implements OnInit {
  tipo: 'aluno' | 'instrutor' = 'aluno';
  nome = '';
  email = '';
  telefone = '';
  senha = '';
  confirmacao_senha = '';
  erro = '';
  loading = false;

  constructor(private route: ActivatedRoute, private router: Router, private api: ApiService) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const t = params.get('tipo');
      this.tipo = t === 'instrutor' ? 'instrutor' : 'aluno';
      this.erro = '';
    });
  }

  cadastrar() {
    this.erro = '';
    this.loading = true;
    this.api.cadastro(this.tipo, {
      nome: this.nome,
      email: this.email,
      telefone: this.telefone,
      senha: this.senha,
      confirmacao_senha: this.confirmacao_senha
    }).subscribe({
      next: res => {
        this.loading = false;
        this.api.flash(res.message || 'Conta criada com sucesso!', 'success');
        this.router.navigate([`/login/${this.tipo}`]);
      },
      error: err => {
        this.loading = false;
        this.erro = err.error?.error || 'Erro ao cadastrar.';
        this.api.flash(this.erro, 'danger');
      }
    });
  }
}
