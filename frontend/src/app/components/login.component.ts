import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['../../assets/css/login.css'],
  template: `
    <section class="auth-section">
      <div class="container">
        <div class="auth-card">
          <div class="auth-logo">IRON<span>FIT</span></div>
          <h1 class="auth-title">BEM-VINDO DE VOLTA</h1>
          <p class="auth-subtitle">Acesse sua conta e continue sua jornada</p>

          <div class="tipo-toggle">
            <a routerLink="/login/aluno" [class.active]="tipo === 'aluno'">Aluno</a>
            <a routerLink="/login/instrutor" [class.active]="tipo === 'instrutor'">Instrutor</a>
          </div>

          <form (ngSubmit)="entrar()">
            <div class="field">
              <label>E-mail</label>
              <input type="email" [(ngModel)]="email" name="email" placeholder="seu@email.com" required>
            </div>
            <div class="field">
              <label>Senha</label>
              <input type="password" [(ngModel)]="senha" name="senha" placeholder="••••••••" required>
            </div>
            <div class="field-error" *ngIf="erro">{{ erro }}</div>
            <button type="submit" class="btn-submit" [disabled]="loading">
              {{ loading ? 'Entrando...' : (tipo === 'aluno' ? 'Entrar como Aluno' : 'Entrar como Instrutor') }}
            </button>
          </form>

          <div class="auth-footer">
            Não tem conta?
            <a [routerLink]="tipo === 'aluno' ? '/cadastro/aluno' : '/cadastro/instrutor'">
              Cadastre-se
            </a>
          </div>
        </div>
      </div>
    </section>
  `
})
export class LoginComponent implements OnInit {
  tipo: 'aluno' | 'instrutor' = 'aluno';
  email = '';
  senha = '';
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

  entrar() {
    this.erro = '';
    this.loading = true;
    this.api.login(this.tipo, { email: this.email, senha: this.senha }).subscribe({
      next: res => {
        this.loading = false;
        this.api.flash(res.message || 'Login realizado!', 'success');
        const u = res.user;
        if (u.role === 'admin') {
          this.router.navigate(['/admin']);
        } else if (u.role === 'instrutor') {
          this.router.navigate(['/instrutor/dashboard']);
        } else if (!u.id_plano) {
          this.router.navigate(['/aluno/escolher-plano']);
        } else {
          this.router.navigate(['/aluno/dashboard']);
        }
      },
      error: err => {
        this.loading = false;
        this.erro = err.error?.error || 'Erro ao fazer login.';
        this.api.flash(this.erro, 'danger');
      }
    });
  }
}
