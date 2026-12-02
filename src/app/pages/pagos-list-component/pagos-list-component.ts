import { Component, computed, effect, inject, output, signal } from '@angular/core';
import { PagosService } from '../../services/pagos-service';
import { Auth, user } from '@angular/fire/auth';
import { Router, RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe, NgClass } from '@angular/common';
import { collection, DocumentReference, Firestore, getDoc } from 'firebase/firestore';
import { collectionData } from '@angular/fire/firestore';
import { combineLatest, forkJoin, switchMap } from 'rxjs';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { SidebarService } from '../../services/sidebar-service';
import { ToastService } from '../../services/toast-service';
import { Pago } from '../../interfaces/pago';
import { TypeResponse } from '../../interfaces/operation-response';
import { ConfirmationModalComponent } from '../confirmation-modal-component/confirmation-modal-component';
type Periodo = 'actual' | 'pasado' | 'antepasado';

export type NivelEstado = {
  color: 'verde' | 'amarillo' | 'naranjado' | 'rojo';
  daisyClass: string;
  mensaje: string;
};

@Component({
  selector: 'app-pagos-list-component',
  templateUrl: './pagos-list-component.html',
  styleUrl: './pagos-list-component.css',
  imports: [CurrencyPipe, ConfirmationModalComponent]
})
export class PagosListComponent {
  private pagosService = inject(PagosService);
  private router = inject(Router);
  private auth = inject(Auth);
  sidebarService = inject(SidebarService);
  toastService = inject(ToastService);

  NOMBRE_ESTADO_DEFAULT = 'Sin empezar'

  private readonly coleccion_local = 'gastos';
  private readonly coleccion_foranea = 'plantillas';

  usuario = toSignal(user(this.auth), { initialValue: null });

  today = new Date().getDate();
  mesActual = new Date().getMonth() + 1;
  anhoActual = new Date().getFullYear();

  isConfirmationModalOpen = signal(false);
  selectedObject = signal<any | null>(null);

  listaPagos = signal<Pago[]>([]);
  cantidadPagos = signal(0);

  periodoSeleccionado = signal<Periodo>('actual');

  filtroFecha = computed(() => {
    const periodo = this.periodoSeleccionado();
    if (periodo === 'pasado') return this.restarMeses(1);
    if (periodo === 'antepasado') return this.restarMeses(2);
    return { mes: this.mesActual, anho: this.anhoActual };
  })

  private restarMeses(offset: number): { mes: number; anho: number } {
    const baseZero = this.mesActual - 1 - offset;
    const deltaAnho = Math.floor(baseZero / 12);
    const mesNormalizado = ((baseZero % 12) + 12) % 12 + 1;

    return {
      mes: mesNormalizado,
      anho: this.anhoActual + deltaAnho,
    };
  }

  //pagosRaw = toSignal(this.pagosService.getPagosDelUsuario(this.mesActual, this.anhoActual), { initialValue: [] });
  pagosRaw = toSignal(
    toObservable(this.filtroFecha).pipe(
      switchMap(({ mes, anho }) => this.pagosService.getPagosDelUsuario(mes, anho))
    ),
    { initialValue: [] }
  );
  categorias = toSignal(this.pagosService.getCategorias(), { initialValue: [] });
  estados = toSignal(this.pagosService.getEstados(), { initialValue: [] });

  pagos = computed(() => {
    const listaPagos = this.pagosRaw();
    const listaCategorias = this.categorias();
    const listaEstados = this.estados();

    if (!listaPagos.length) return [];

    return listaPagos.map((item: any) => {
      const estadoId = item.estado?.id;
      const categoriaId = item.categoria?.id;
      const catMatch = listaCategorias.find(c => c.id === categoriaId);
      const estMatch = listaEstados.find(e => e.id === estadoId);

      return {
        ...item,
        nombreCategoria: catMatch ? catMatch.nombre : 'Sin categoría',
        colorCategoria: catMatch ? catMatch.color : '#000000',

        nombreEstado: estMatch ? estMatch.nombre : 'Sin estado',
        colorEstado: estMatch ? estMatch.color : '#000000'
      };
    })
      .sort((a, b) => {
        // 1. Si uno es "Sin empezar" y el otro no, priorizamos "Sin empezar"
        const aEsSinEmpezar = a.nombreEstado === 'Sin empezar';
        const bEsSinEmpezar = b.nombreEstado === 'Sin empezar';

        if (aEsSinEmpezar && !bEsSinEmpezar) return -1;
        if (!aEsSinEmpezar && bEsSinEmpezar) return 1;

        // 2. Si ambos son "Sin empezar" (o ambos son de otro estado),
        // ordenamos por día de vencimiento ascendente (1 al 31)
        return (a.dia_vencimiento ?? 0) - (b.dia_vencimiento ?? 0);
      });
  });

  conteoPorEstado = computed(() => {
    const listaPagos = this.pagos();
    const listaEstados = this.estados();

    if (!listaEstados.length) return [];

    return listaEstados
      .map((estado: any) => {
        const cantidad = listaPagos.filter(p => p.nombreEstado === estado.nombre || p.estado?.id === estado.id).length;
        const suma = listaPagos.filter(pago => pago.nombreEstado === estado.nombre || pago.estado?.id === estado.id).reduce((acc, pago) => acc + (pago.monto_estimado || 0), 0);
        return {
          id: estado.id,
          nombre: estado.nombre,
          color: estado.color,
          cantidad,
          suma
        };
      })
      .sort((a, b) => {
        if (a.nombre === 'Sin empezar') return -1;
        if (b.nombre === 'Sin empezar') return 1;
        return a.nombre.localeCompare(b.nombre);
      });
  });

  private periodoActual = { mes: this.mesActual, anho: this.anhoActual };
  private periodoPasado = this.restarMeses(1);
  private periodoAntepasado = this.restarMeses(2);

  private resumenPendientes = toSignal(
    combineLatest({
      actual: this.pagosService.getPagosDelUsuario(this.periodoActual.mes, this.periodoActual.anho),
      pasado: this.pagosService.getPagosDelUsuario(this.periodoPasado.mes, this.periodoPasado.anho),
      antepasado: this.pagosService.getPagosDelUsuario(
        this.periodoAntepasado.mes,
        this.periodoAntepasado.anho
      ),
    }).pipe(
      switchMap(async ({ actual, pasado, antepasado }) => {
        const [pendienteActual, pendientePasado, pendienteAntepasado] = await Promise.all([
          this.tieneEstadoPendiente(actual),
          this.tieneEstadoPendiente(pasado),
          this.tieneEstadoPendiente(antepasado),
        ]);

        return {
          pendienteActual,
          pendientePasado,
          pendienteAntepasado,
        };
      })
    ),
    {
      initialValue: {
        pendienteActual: false,
        pendientePasado: false,
        pendienteAntepasado: false,
      },
    }
  );

  private async tieneEstadoPendiente(pagos: any[]): Promise<boolean> {
    if (!pagos.length) return false;

    const resultados = await Promise.all(
      pagos.map((p) => this.compararDatosInternos(p.estado, this.NOMBRE_ESTADO_DEFAULT))
    );
    return resultados.some(Boolean);
  }

  compararDatosInternos = async (
    docRef: DocumentReference | null | undefined,
    valorEsperado: string
  ): Promise<boolean> => {
    if (!docRef) return false;

    try {
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        const valorCampo: string = data['nombre'];
        return valorCampo === valorEsperado;
      }

      return false;
    } catch (error) {
      console.error('Error al comparar datos internos:', error);
      return false;
    }
  };

  estadoPago = computed<NivelEstado>(() => {
    const { pendienteActual, pendientePasado, pendienteAntepasado } = this.resumenPendientes();

    if (pendienteAntepasado) {
      return {
        color: 'rojo',
        daisyClass: 'status-error',
        mensaje: 'Tienes pagos pendientes del mes antepasado',
      };
    }

    if (pendientePasado) {
      return {
        color: 'naranjado',
        // Si tu versión de DaisyUI no tiene status-orange, usa status-warning o una clase custom con color naranja
        daisyClass: 'status-warning text-orange-500',
        mensaje: 'Tienes pagos pendientes del mes pasado',
      };
    }

    if (pendienteActual) {
      return {
        color: 'amarillo',
        daisyClass: 'status-warning',
        mensaje: 'Tienes pagos pendientes este mes',
      };
    }

    return {
      color: 'verde',
      daisyClass: 'status-success',
      mensaje: 'Todos los pagos están al día',
    };
  });


  constructor() {
    effect(() => {
      console.log(this.filtroFecha())
      console.log(this.resumenPendientes())
      // Esto se disparará dos veces: primero con [] y luego con los datos reales cuando lleguen de Firebase
      //console.log('Datos actuales de la señal pagos():', this.pagosRaw());
      //console.log('Datos actuales de la señal categorias():', this.categorias());
      //console.log('Datos actuales de la señal estados():', this.estados());

      //effect(() => {
      console.log('Usuario actual:', this.usuario()?.uid);
      //});
    });
  }

  pedirConfirmacion(registro: Pago) {
    this.selectedObject.set(registro);
    this.isConfirmationModalOpen.set(true);
  }

  onConfirmDelete(confirmed: boolean) {
    this.isConfirmationModalOpen.set(false);
    const object = this.selectedObject();
    this.selectedObject.set(null);

    if (!confirmed || object === null) return;

    this.eliminar(object);
  }

  async cambiarEstado(pagoId: string, event: Event) {
    const selectElement = event.target as HTMLSelectElement;
    const nuevoEstadoId = selectElement.value;

    try {
      await this.pagosService.actualizarEstadoPago(pagoId, nuevoEstadoId);
    } catch (error) {
      console.error('Error al actualizar el estado:', error);
      this.toastService.error('Error al actualizar el estado: ' + error);
    }
  }

  inicializarMesGastos() {
    this.pagosService.inicializarMesGastos()
      .then((response) => {
        this.toastService.showFromResponse(response);
      })
      .catch((error) => {
        console.error('Error al copiar la plantilla:', error);
        this.toastService.notify(TypeResponse.ERROR, 'Error al eliminar la plantilla ' + error);
        this.toastService.error('Error al copiar la plantilla:' + error);
      });
  }

  eliminar(pago: Pago) {
    this.pagosService.deleteDoc(this.coleccion_local, pago.id)
      .then((response) => {
        this.toastService.showFromResponse(response);
      })
      .catch((error) => {
        this.toastService.error('Error al eliminar el pago ' + error);
        console.error('Error al eliminar la plantilla:', error);
      });
  }

}
