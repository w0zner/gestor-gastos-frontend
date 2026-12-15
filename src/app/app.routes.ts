import { Routes } from '@angular/router';
import { AuthGuard } from '@angular/fire/auth-guard';

export const routes: Routes = [
  {
    path: 'auth',
    loadComponent: () =>
      import('./pages/auth/auth/auth-component').then((m) => m.AuthComponent),
  },
  {
    path: 'inicio',
    loadComponent: () =>
      import('./pages/layout/inicio/inicio-component').then(
        (m) => m.InicioComponent
      ),
    canActivate: [AuthGuard],
    children: [
      {
        path: 'pagos',
        loadComponent: () =>
          import('./pages/pagos/list/pagos-list-component').then(
            (m) => m.PagosListComponent
          ),
      },
      {
        path: 'plantillas',
        loadComponent: () =>
          import(
            './pages/plantillas/plantillas-list-component/plantillas-list-component'
          ).then((m) => m.PlantillasListComponent),
      },
      {
        path: 'categorias',
        loadComponent: () =>
          import(
            './pages/categorias/list/categorias-list-component'
          ).then((m) => m.CategoriasListComponent),
      },
      {
        path: 'estados',
        loadComponent: () =>
          import('./pages/estados/list/estados-list-component').then(
            (m) => m.EstadosListComponent
          ),
      },
      { path: '', redirectTo: 'pagos', pathMatch: 'full' },
    ],
  },
  { path: '', redirectTo: 'auth', pathMatch: 'full' },
  { path: '**', redirectTo: 'auth' },
];
