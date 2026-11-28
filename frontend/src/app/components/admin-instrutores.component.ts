import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-instrutores',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrls: ['../../assets/css/instrutores.css'],
  template: `
    <section class="admin-section">
      <div class="container">
        <div class="admin-nav">
          <a routerLink="/admin">Visão Geral</a>
          <a routerLink="/admin/alunos">Alunos</a>
          <a routerLink="/admin/instrutores" class="active">Instrutores</a>
          <a routerLink="/admin/planos">Planos</a>
        </div>

        <div class="page-header">
          <h1>INSTRUTORES CADASTRADOS</h1>
          <p>{{ instrutores.length }} instrutor(es) no sistema</p>
        </div>

        <div class="inst-grid" *ngIf="instrutores.length > 0; else vazio">
          <div class="inst-card" *ngFor="let inst of instrutores">
            <div class="inst-header">
              <div class="inst-avatar">{{ inst.inicial }}</div>
              <div>
                <div class="inst-nome">{{ inst.nome }}</div>
                <div class="inst-email">{{ inst.email }}</div>
              </div>
            </div>

            <div class="inst-stats">
              <div class="inst-stat">
                <div class="inst-stat-num">{{ inst.qtd_alunos }}</div>
                <div class="inst-stat-label">Alunos</div>
              </div>
              <div class="inst-stat">
                <div class="inst-stat-num">{{ inst.qtd_livres }}</div>
                <div class="inst-stat-label">Livres</div>
              </div>
              <div class="inst-stat">
                <div class="inst-stat-num">{{ inst.telefone || '—' }}</div>
                <div class="inst-stat-label">Telefone</div>
              </div>
            </div>

            <button type="button" class="btn-remover" (click)="remover(inst)">Remover Instrutor</button>
            <a [routerLink]="['/admin/instrutores/editar', inst.id]" class="btn-editar"
               style="display:block; text-align:center; margin-top:8px;">Editar Instrutor</a>
          </div>
        </div>

        <ng-template #vazio>
          <div class="empty-state">
            <p>Nenhum instrutor cadastrado ainda.</p>
          </div>
        </ng-template>
      </div>
    </section>
  `
})
export class AdminInstrutoresComponent implements OnInit {
  instrutores: any[] = [];

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar() {
    this.api.getAdminInstrutores().subscribe({
      next: res => this.instrutores = res.instrutores || [],
      error: () => this.router.navigate(['/login/instrutor'])
    });
  }

  remover(inst: any) {
    if (!confirm(`Remover ${inst.nome}? Todos os agendamentos serão cancelados.`)) return;
    this.api.deleteAdminInstrutor(inst.id).subscribe({
      next: res => {
        this.api.flash(res.message, 'info');
        this.carregar();
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao remover.', 'danger')
    });
  }
}
