import { Component, inject, signal } from '@angular/core';
import { SidebarService } from '../../../services/sidebar-service';
import { Auth, user } from '@angular/fire/auth';
import { GenericService } from '../../../services/generic-service';
import { toSignal } from '@angular/core/rxjs-interop';
import { EstadosFormComponent } from '../form/estados-form-component';
import { ConfirmationModalComponent } from '../../../shared/confirmation-modal/confirmation-modal-component';
import { ToastService } from '../../../services/toast-service';
import { ESTADOS } from '../../../interfaces/estados'

@Component({
  selector: 'app-estados-list-component',
  imports: [EstadosFormComponent, ConfirmationModalComponent],
  templateUrl: './estados-list-component.html',
  styleUrl: './estados-list-component.css',
})
export class EstadosListComponent {
  sidebarService = inject(SidebarService);
  private auth = inject(Auth);
  private toastService = inject(ToastService);
  private genericService = inject(GenericService)

  isConfirmationModalOpen = signal(false);
  selectedObject = signal<any | null>(null);

  private readonly coleccion_local = 'estados';

  usuario = toSignal(user(this.auth), { initialValue: null });

  isModalOpen = signal(false);
  selectedItem = signal<any | null>(null);

  estados = toSignal(this.genericService.obtenerColeccionSimple(this.coleccion_local), { initialValue: [] });

  openCreateModal() {
    this.selectedItem.set(null);
    this.isModalOpen.set(true);
  }

  openEditModal(item: any) {
    this.selectedItem.set(item);
    this.isModalOpen.set(true);
  }

  closeModal() {
    this.isModalOpen.set(false);
    this.selectedItem.set(null);
  }

  async manejoGuardado(event: { id?: string; payload: Omit<any, 'id'> }) {
    if (event.id) {
      console.log('Guardando cambios en el pago con ID:', event.id, 'con datos:', event.payload);
      const response = await this.genericService.updateDoc(this.coleccion_local, event.id, event.payload);
      this.toastService.showFromResponse(response);
    } else {
      console.log('Creando nuevo pago con datos:', event.payload);
      const response = await this.genericService.createDoc(this.coleccion_local, event.payload);
      this.toastService.showFromResponse(response);
    }
    this.closeModal();
  }


  copiar(item: any) {
    this.genericService.copiarDocumento(this.coleccion_local, this.coleccion_local, item.id)
      .then(() => {
        console.log("Copia realizada")
      })
      .catch((error) => {
        console.error("Error ", error)
      })
  }

  eliminar(item: any) {
    if (!item.id) {
      console.error('No se puede eliminar la plantilla: ID no definido.');
      return;
    }

    if (item.nombre == ESTADOS.DEFAULT) {
      return;
    }

    this.genericService.deleteDoc(this.coleccion_local, item.id)
      .then((response) => {
        console.log(`El registro con ID ${item.id} eliminada con éxito.`);
        this.toastService.showFromResponse(response);
      })
      .catch((error) => {
        console.error('Error al eliminar la plantilla:', error);
      });
  }

  pedirConfirmacion(registro: any) {
    if (registro.nombre == ESTADOS.DEFAULT) {
      return this.toastService.info('El estado seleccionado no se puede eliminar.')
    } else {
      this.selectedObject.set(registro);
      this.isConfirmationModalOpen.set(true);
    }
  }

  onConfirmDelete(confirmed: boolean) {
    this.isConfirmationModalOpen.set(false);
    const object = this.selectedObject();
    this.selectedObject.set(null);

    if (!confirmed || object === null) return;

    this.eliminar(object);
  }

}
