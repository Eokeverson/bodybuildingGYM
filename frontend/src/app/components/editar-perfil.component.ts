import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, UserSession } from '../services/api.service';

@Component({
  selector: 'app-editar-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['../../assets/css/editarUsuario.css'],
  template: `
    <section class="admin-section" *ngIf="user">
      <div class="container">
        <a [routerLink]="user.role === 'aluno' ? '/aluno/dashboard' : '/instrutor/dashboard'" class="voltar-link">
          ← Voltar ao dashboard
        </a>

        <div class="edit-card">
          <div class="edit-header">
            <span class="edit-badge">✏ Editar Perfil</span>
            <div class="edit-title">{{ user.nome | uppercase }}</div>
            <div class="edit-sub">Altere suas informações pessoais</div>
          </div>

          <form (ngSubmit)="salvar()">
            <div class="field">
              <label>Nome</label>
              <input type="text" [(ngModel)]="nome" name="nome" required>
            </div>
            <div class="field">
              <label>E-mail</label>
              <input type="email" [(ngModel)]="email" name="email" required>
            </div>
            <div class="field">
              <label>Telefone</label>
              <input type="text" [(ngModel)]="telefone" name="telefone" required>
            </div>
            <div class="field-error" *ngIf="erro">{{ erro }}</div>
            <button type="submit" class="btn-salvar">Salvar Alterações</button>
          </form>
        </div>
      </div>
    </section>
  `
})
export class EditarPerfilComponent implements OnInit {
  user: UserSession | null = null;
  nome = '';
  email = '';
  telefone = '';
  erro = '';

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.api.checkSession().subscribe(res => {
      if (!res.authenticated) {
        this.router.navigate(['/']);
        return;
      }
      this.user = res.user;
      this.nome = res.user.nome;
      this.email = res.user.email;
      this.telefone = res.user.telefone;
    });
  }

  salvar() {
    this.erro = '';
    this.api.editarPerfil({ nome: this.nome, email: this.email, telefone: this.telefone }).subscribe({
      next: res => {
        this.api.flash(res.message, 'success');
        const dest = this.user?.role === 'aluno' ? '/aluno/dashboard' : '/instrutor/dashboard';
        this.router.navigate([dest]);
      },
      error: err => {
        this.erro = err.error?.error || 'Erro ao atualizar perfil.';
        this.api.flash(this.erro, 'danger');
      }
    });
  }
}
