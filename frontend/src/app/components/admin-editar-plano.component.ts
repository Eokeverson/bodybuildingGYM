import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-editar-plano',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['../../assets/css/editarPlano.css'],
  template: `
    <section class="admin-section" *ngIf="plano">
      <div class="container">
        <div class="admin-nav">
          <a routerLink="/admin">Visão Geral</a>
          <a routerLink="/admin/alunos">Alunos</a>
          <a routerLink="/admin/instrutores">Instrutores</a>
          <a routerLink="/admin/planos" class="active">Planos</a>
        </div>

        <a routerLink="/admin/planos" class="voltar-link">← Voltar para Planos</a>

        <div class="edit-card">
          <div class="edit-header">
            <span class="edit-badge">Editando Plano</span>
            <div class="edit-title">{{ plano.nome | uppercase }}</div>
            <div class="edit-sub">ID #{{ plano.id }} — altere os campos desejados</div>
          </div>

          <form (ngSubmit)="salvar()">
            <div class="field">
              <label>Nome do Plano</label>
              <input type="text" [(ngModel)]="plano.nome" name="nome" required>
            </div>
            <div class="field">
              <label>Preço (R$)</label>
              <input type="number" step="0.01" [(ngModel)]="plano.preco" name="preco" required>
            </div>
            <div class="field">
              <label>Vantagens</label>
              <textarea [(ngModel)]="plano.vantagens" name="vantagens" rows="3" required></textarea>
            </div>
            <div class="field">
              <label>Desvantagens</label>
              <textarea [(ngModel)]="plano.desvantagens" name="desvantagens" rows="3"></textarea>
            </div>
            <button type="submit" class="btn-salvar">Salvar Alterações</button>
          </form>
        </div>
      </div>
    </section>
  `
})
export class AdminEditarPlanoComponent implements OnInit {
  id = 0;
  plano: any = null;

  constructor(private route: ActivatedRoute, private router: Router, private api: ApiService) {}

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.api.getAdminPlano(this.id).subscribe({
      next: res => this.plano = res.plano,
      error: () => this.router.navigate(['/admin/planos'])
    });
  }

  salvar() {
    this.api.updateAdminPlano(this.id, this.plano).subscribe({
      next: res => {
        this.api.flash(res.message, 'success');
        this.router.navigate(['/admin/planos']);
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao editar plano.', 'danger')
    });
  }
}
