import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-editar-usuario',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['../../assets/css/editarUsuario.css'],
  template: `
    <section class="admin-section" *ngIf="usuario">
      <div class="container">
        <div class="admin-nav">
          <a routerLink="/admin">Visão Geral</a>
          <a routerLink="/admin/alunos" [class.active]="tipo === 'Aluno'">Alunos</a>
          <a routerLink="/admin/instrutores" [class.active]="tipo === 'Instrutor'">Instrutores</a>
          <a routerLink="/admin/planos">Planos</a>
        </div>

        <a [routerLink]="tipo === 'Aluno' ? '/admin/alunos' : '/admin/instrutores'" class="voltar-link">
          ← Voltar para {{ tipo }}s
        </a>

        <div class="edit-card">
          <div class="edit-header">
            <span class="edit-badge">✏ Editando {{ tipo }}</span>
            <div class="edit-title">{{ usuario.nome | uppercase }}</div>
            <div class="edit-sub">ID #{{ usuario.id }} — altere os campos desejados</div>
          </div>

          <form (ngSubmit)="salvar()">
            <div class="field">
              <label>Nome</label>
              <input type="text" [(ngModel)]="usuario.nome" name="nome" required>
            </div>
            <div class="field">
              <label>E-mail</label>
              <input type="email" [(ngModel)]="usuario.email" name="email" required>
            </div>
            <div class="field">
              <label>Telefone</label>
              <input type="text" [(ngModel)]="usuario.telefone" name="telefone" required>
            </div>
            <button type="submit" class="btn-salvar">Salvar Alterações</button>
          </form>
        </div>
      </div>
    </section>
  `
})
export class AdminEditarUsuarioComponent implements OnInit {
  tipo: 'Aluno' | 'Instrutor' = 'Aluno';
  id = 0;
  usuario: any = null;

  constructor(private route: ActivatedRoute, private router: Router, private api: ApiService) {}

  ngOnInit(): void {
    this.tipo = this.route.snapshot.data['tipo'] === 'Instrutor' ? 'Instrutor' : 'Aluno';
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    const req = this.tipo === 'Aluno' ? this.api.getAdminAluno(this.id) : this.api.getAdminInstrutor(this.id);
    req.subscribe({
      next: res => this.usuario = res.usuario,
      error: () => this.router.navigate([this.tipo === 'Aluno' ? '/admin/alunos' : '/admin/instrutores'])
    });
  }

  salvar() {
    const req = this.tipo === 'Aluno'
      ? this.api.updateAdminAluno(this.id, this.usuario)
      : this.api.updateAdminInstrutor(this.id, this.usuario);

    req.subscribe({
      next: res => {
        this.api.flash(res.message, 'success');
        this.router.navigate([this.tipo === 'Aluno' ? '/admin/alunos' : '/admin/instrutores']);
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao editar.', 'danger')
    });
  }
}
