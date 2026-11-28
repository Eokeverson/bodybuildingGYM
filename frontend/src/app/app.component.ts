import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { ApiService, UserSession, FlashMsg } from './services/api.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterOutlet],
  template: `
    <nav class="navbar navbar-expand-lg fixed-top" id="mainNav" [class.scrolled]="scrolled">
      <div class="container">
        <a class="navbar-brand" routerLink="/">
          <span class="brand-icon"><img width="24px" src="/assets/img/raio.png" alt="Raio"></span> IRON<span class="brand-accent">FIT</span>
        </a>

        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu">
          <span class="toggler-icon"></span>
          <span class="toggler-icon"></span>
          <span class="toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="navMenu">
          <ul class="navbar-nav ms-auto align-items-center gap-2">
            <li class="nav-item">
              <a class="nav-link" routerLink="/">Início</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/" fragment="planos">Planos</a>
            </li>

            <ng-container *ngIf="user; else guestLinks">
              <li class="nav-item">
                <a class="nav-link" [routerLink]="getDashboardRoute()">Dashboard</a>
              </li>
              <li class="nav-item">
                <a class="nav-link btn-nav-outline" href="javascript:void(0)" (click)="sair()">Sair</a>
              </li>
            </ng-container>

            <ng-template #guestLinks>
              <li class="nav-item dropdown">
                <a class="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown">Entrar</a>
                <ul class="dropdown-menu dropdown-menu-dark dropdown-menu-end">
                  <li><a class="dropdown-item" routerLink="/login/aluno">Como Aluno</a></li>
                  <li><a class="dropdown-item" routerLink="/login/instrutor">Como Instrutor</a></li>
                </ul>
              </li>
              <li class="nav-item dropdown">
                <a class="nav-link btn-nav-solid dropdown-toggle" href="#" data-bs-toggle="dropdown">Cadastrar</a>
                <ul class="dropdown-menu dropdown-menu-dark dropdown-menu-end">
                  <li><a class="dropdown-item" routerLink="/cadastro/aluno">Como Aluno</a></li>
                  <li><a class="dropdown-item" routerLink="/cadastro/instrutor">Como Instrutor</a></li>
                </ul>
              </li>
            </ng-template>
          </ul>
        </div>
      </div>
    </nav>

    <div class="flash-container" *ngIf="flashes.length > 0">
      <div *ngFor="let f of flashes" class="flash-msg" [ngClass]="'flash-' + f.category">
        {{ f.text }}
      </div>
    </div>

    <main>
      <router-outlet></router-outlet>
    </main>

    <footer>
      <div class="container">
        <div class="row gy-4 mb-4">
          <div class="col-md-4">
            <div class="brand">IRON<span>FIT</span></div>
            <p class="mt-2">Transformando corpos e mentes desde 2010. Venha fazer parte da nossa família.</p>
          </div>
          <div class="col-md-4">
            <p class="fw-600 text-white mb-2">Links</p>
            <ul class="list-unstyled d-flex flex-column gap-1">
              <li><a routerLink="/">Início</a></li>
              <li><a routerLink="/" fragment="planos">Planos</a></li>
              <li *ngIf="!user"><a routerLink="/cadastro/aluno">Cadastrar</a></li>
            </ul>
          </div>
          <div class="col-md-4">
            <p class="fw-600 text-white mb-2">Contato</p>
            <p>Av Maria Quitéria, 2116 — Centro, Feira de Santana- BA, 44001-008</p>
            <p>(11) 4002-8922</p>
            <p>contato&#64;ironfit.com.br</p>
          </div>
        </div>
        <hr style="border-color: var(--border)">
        <p class="text-center mt-3">© 2026 IronFit. Todos os direitos reservados.</p>
      </div>
    </footer>
  `
})
export class AppComponent implements OnInit {
  user: UserSession | null = null;
  flashes: FlashMsg[] = [];
  scrolled = false;

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.api.user$.subscribe(u => this.user = u);
    this.api.flash$.subscribe(f => this.flashes = f);
    this.api.checkSession().subscribe({ error: () => {} });
  }

  @HostListener('window:scroll')
  onScroll() {
    this.scrolled = window.scrollY > 50;
  }

  getDashboardRoute(): string {
    if (!this.user) return '/';
    if (this.user.role === 'admin') return '/admin';
    if (this.user.role === 'instrutor') return '/instrutor/dashboard';
    return '/aluno/dashboard';
  }

  sair() {
    this.api.logout().subscribe({
      next: (res) => {
        this.api.flash(res.message || 'Você saiu da sua conta.', 'info');
        this.router.navigate(['/']);
      },
      error: () => this.router.navigate(['/'])
    });
  }
}
