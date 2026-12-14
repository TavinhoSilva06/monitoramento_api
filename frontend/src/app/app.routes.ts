import { Routes } from '@angular/router';
import { PainelPage } from './pages/painel/painel.page';
import { ApiDetalhePage } from './pages/api-detalhe/api-detalhe.page';
import { ApiFormPage } from './pages/api-form/api-form.page';

export const routes: Routes = [
  { path: '', component: PainelPage, title: 'Painel · Monitor de APIs' },
  { path: 'apis/nova', component: ApiFormPage, title: 'Nova API · Monitor de APIs' },
  { path: 'apis/:id/editar', component: ApiFormPage, title: 'Editar API · Monitor de APIs' },
  { path: 'apis/:id', component: ApiDetalhePage, title: 'Detalhe · Monitor de APIs' },
  { path: '**', redirectTo: '' },
];
