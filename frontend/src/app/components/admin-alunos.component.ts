import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-alunos',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrls: ['../../assets/css/alunos.css'],
  template: `
    <section class="admin-section">
      <div class="container">
        <div class="admin-nav">
          <a routerLink="/admin">Visão Geral</a>
          <a routerLink="/admin/alunos" class="active">Alunos</a>
          <a routerLink="/admin/instrutores">Instrutores</a>
          <a routerLink="/admin/planos">Planos</a>
        </div>

        <div class="page-header">
          <h1>ALUNOS CADASTRADOS</h1>
          <p>{{ alunos.length }} aluno(s) no sistema</p>
        </div>

        <div class="table-card">
          <div class="table-responsive" *ngIf="alunos.length > 0; else vazio">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Telefone</th>
                  <th>Plano</th>
                  <th>Aula</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let aluno of alunos">
                  <td style="color:var(--muted)">{{ aluno.id }}</td>
                  <td><strong>{{ aluno.nome }}</strong></td>
                  <td style="color:var(--muted)">{{ aluno.email }}</td>
                  <td style="color:var(--muted)">{{ aluno.telefone || '—' }}</td>
                  <td>
                    <span class="badge-plano" *ngIf="aluno.plano_nome">{{ aluno.plano_nome }}</span>
                    <span class="badge-sem-plano" *ngIf="!aluno.plano_nome">Sem plano</span>
                  </td>
                  <td>
                    <span class="badge-aula" *ngIf="aluno.agendado">✓ Agendado</span>
                    <span style="color:var(--muted); font-size:.85rem" *ngIf="!aluno.agendado">—</span>
                  </td>
                  <td>
                    <div style="display:flex; gap:8px; align-items:center;">
                      <button type="button" class="btn-remover" (click)="remover(aluno)">Remover</button>
                      <a [routerLink]="['/admin/alunos/editar', aluno.id]" class="btn-editar">Editar</a>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #vazio>
            <div class="empty-state">
              <p style="font-size:2rem">🏃</p>
              <p>Nenhum aluno cadastrado ainda.</p>
            </div>
          </ng-template>
        </div>
      </div>
    </section>
  `
})
export class AdminAlunosComponent implements OnInit {
  alunos: any[] = [];

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar() {
    this.api.getAdminAlunos().subscribe({
      next: res => this.alunos = res.alunos || [],
      error: () => this.router.navigate(['/login/instrutor'])
    });
  }

  remover(aluno: any) {
    if (!confirm(`Remover ${aluno.nome}? Esta ação é irreversível.`)) return;
    this.api.deleteAdminAluno(aluno.id).subscribe({
      next: res => {
        this.api.flash(res.message, 'info');
        this.carregar();
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao remover aluno.', 'danger')
    });
  }
}
