import { Routes } from '@angular/router';
import { HomeComponent } from './components/home.component';
import { LoginComponent } from './components/login.component';
import { CadastroComponent } from './components/cadastro.component';
import { DashboardAlunoComponent } from './components/dashboard-aluno.component';
import { EscolherPlanoComponent } from './components/escolher-plano.component';
import { AgendarComponent } from './components/agendar.component';
import { EditarPerfilComponent } from './components/editar-perfil.component';
import { DashboardInstrutorComponent } from './components/dashboard-instrutor.component';
import { AdminPainelComponent } from './components/admin-painel.component';
import { AdminAlunosComponent } from './components/admin-alunos.component';
import { AdminInstrutoresComponent } from './components/admin-instrutores.component';
import { AdminPlanosComponent } from './components/admin-planos.component';
import { AdminEditarUsuarioComponent } from './components/admin-editar-usuario.component';
import { AdminEditarPlanoComponent } from './components/admin-editar-plano.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login/:tipo', component: LoginComponent },
  { path: 'cadastro/:tipo', component: CadastroComponent },

  // Aluno
  { path: 'aluno/dashboard', component: DashboardAlunoComponent },
  { path: 'aluno/escolher-plano', component: EscolherPlanoComponent, data: { modo: 'escolher' } },
  { path: 'aluno/trocar-plano', component: EscolherPlanoComponent, data: { modo: 'trocar' } },
  { path: 'aluno/agendar', component: AgendarComponent },
  { path: 'aluno/editar-perfil', component: EditarPerfilComponent },

  // Instrutor
  { path: 'instrutor/dashboard', component: DashboardInstrutorComponent },
  { path: 'instrutor/editar-perfil', component: EditarPerfilComponent },

  // Admin
  { path: 'admin', component: AdminPainelComponent },
  { path: 'admin/alunos', component: AdminAlunosComponent },
  { path: 'admin/alunos/editar/:id', component: AdminEditarUsuarioComponent, data: { tipo: 'Aluno' } },
  { path: 'admin/instrutores', component: AdminInstrutoresComponent },
  { path: 'admin/instrutores/editar/:id', component: AdminEditarUsuarioComponent, data: { tipo: 'Instrutor' } },
  { path: 'admin/planos', component: AdminPlanosComponent },
  { path: 'admin/planos/editar/:id', component: AdminEditarPlanoComponent },

  { path: '**', redirectTo: '' }
];
