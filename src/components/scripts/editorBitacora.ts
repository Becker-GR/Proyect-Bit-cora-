import { inicializarConfirmacionBorrado, type MostrarSnackbarFn } from './borradoBitacora';
import { llenarTarjeta, type RegistroBitacoraForm } from './tarjetaBitacoraDom';
import {
	cargarRegistrosDemo,
	agregarRegistroDemo,
	actualizarRegistroDemo,
	vaciarRegistrosDemo,
	restaurarRegistrosDemo,
} from './demoStorage';
import type { RegistroDemo } from '../../data/demoCatalogo';

// Listas Desplegables
const allDropdown = document.querySelectorAll<HTMLDetailsElement>('.custom-dropdown');

allDropdown.forEach((dropdown) => {
	const label = dropdown.querySelector('.dropdown-label');

	dropdown.addEventListener('click', (e) => {
		const btn = (e.target as HTMLElement).closest<HTMLElement>('.dropdown-option');
		if (!btn) return;

		const valor = btn.getAttribute('data-value') || btn.textContent?.trim() || '';
		dropdown.dataset.value = valor;

		if (label && btn.textContent) {
			label.textContent = btn.textContent.trim();
			label.classList.remove('text-slate-300', 'text-slate-400', 'font-medium');
			label.classList.add('text-tema', 'font-medium');
		}
		dropdown.removeAttribute('open');
	});
});

document.addEventListener('click', (e) => {
	if (e.target instanceof Node) {
		allDropdown.forEach((dropdown) => {
			if (!dropdown.contains(e.target as Node)) {
				dropdown.removeAttribute('open');
			}
		});
	}
});

// Helper para asignar/leer valor de dropdowns personalizados
const setDropdownVal = (field: string, valor: string) => {
	const dd = document.querySelector<HTMLDetailsElement>(`.custom-dropdown[data-field="${field}"]`);
	if (!dd) return;
	dd.dataset.value = valor;
	const label = dd.querySelector('.dropdown-label');
	if (label) {
		label.textContent = valor;
		label.classList.remove('text-slate-300', 'text-slate-400');
		label.classList.add('text-tema', 'font-medium');
	}
};

const getDropdownVal = (field: string) =>
	document.querySelector<HTMLElement>(`.custom-dropdown[data-field="${field}"]`)?.dataset.value || '';

// Control de Notificaciones Snackbar
const mostrarSnackbar: MostrarSnackbarFn = (mensaje, tipo = 'exito') => {
	window.dispatchEvent(
		new CustomEvent('mostrar-snackbar', {
			detail: { mensaje, tipo },
		})
	);
};

// Control del Modal
const modalOverlay = document.getElementById('modal-overlay');
const modalContenido = document.getElementById('modal-contenido');
const modalTitulo = document.getElementById('modal-titulo');
const btnCancelarModal = document.getElementById('btn-cancelar-modal');
const formEditor = document.getElementById('form-editor') as HTMLFormElement | null;

const btnNuevo = document.getElementById('btn-nuevo');
const btnConfirmar = document.getElementById('btn-confirmar');
const contenedor = document.getElementById('contenedor-registros');
let tarjetaEnEdicion: HTMLElement | null = null;

// Control de Evidencia Fotográfica
const btnAbrirGaleriaDemo = document.getElementById('btn-abrir-galeria-demo');
const previewFotoBox = document.getElementById('preview-foto-box');
const imgPreview = document.getElementById('img-preview') as HTMLImageElement | null;
const nombreFoto = document.getElementById('nombre-foto');
const btnQuitarFoto = document.getElementById('btn-quitar-foto');
const btnVerPreview = document.getElementById('btn-ver-preview');
let fotoActualDataUrl: string = '';

const limpiarFoto = () => {
	fotoActualDataUrl = '';
	if (imgPreview) imgPreview.src = '';
	if (nombreFoto) nombreFoto.textContent = '';
	previewFotoBox?.classList.remove('flex');
	previewFotoBox?.classList.add('hidden');
};

btnAbrirGaleriaDemo?.addEventListener('click', () => {
	window.dispatchEvent(
		new CustomEvent('abrir-galeria-demo', { detail: { actual: fotoActualDataUrl } })
	);
});

window.addEventListener('seleccionar-imagen-demo', (e: Event) => {
	const { src, nombre } = (e as CustomEvent<{ src?: string; nombre?: string }>).detail || {};
	if (!src) return;

	fotoActualDataUrl = src;
	if (imgPreview) imgPreview.src = src;
	if (nombreFoto) nombreFoto.textContent = nombre || 'Imagen seleccionada';
	previewFotoBox?.classList.remove('hidden');
	previewFotoBox?.classList.add('flex');
});

btnQuitarFoto?.addEventListener('click', (e) => {
	e.preventDefault();
	limpiarFoto();
});

btnVerPreview?.addEventListener('click', () => {
	const src = fotoActualDataUrl || imgPreview?.src || '';
	if (!src) return;

	const nombre = nombreFoto?.textContent?.trim() || 'Imagen seleccionada';
	window.dispatchEvent(
		new CustomEvent('abrir-visor-evidencia', {
			detail: {
				src,
				titulo: 'Vista previa de evidencia',
				subtitulo: `${nombre} • Sin guardar aún`,
			},
		})
	);
});

const resetEditor = () => {
	tarjetaEnEdicion = null;
	limpiarFoto();

	formEditor?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea').forEach((el) => (el.value = ''));

	allDropdown.forEach((dd) => {
		delete dd.dataset.value;
		dd.removeAttribute('open');
		const label = dd.querySelector('.dropdown-label');
		if (label && dd.dataset.placeholder) {
			label.textContent = dd.dataset.placeholder;
			label.classList.remove('text-tema', 'font-medium');
			label.classList.add('text-slate-300');
		}
	});
};

const abrirModal = (titulo = 'Registro de Mantenimiento') => {
	if (modalTitulo) modalTitulo.textContent = titulo;
	modalOverlay?.classList.remove('opacity-0', 'pointer-events-none');
	modalOverlay?.classList.add('opacity-100');
	modalContenido?.classList.remove('scale-95');
	modalContenido?.classList.add('scale-100');

	const primerInput = formEditor?.querySelector('input');
	setTimeout(() => primerInput?.focus(), 150);
};

const cerrarModal = () => {
	modalOverlay?.classList.remove('opacity-100');
	modalOverlay?.classList.add('opacity-0', 'pointer-events-none');
	modalContenido?.classList.remove('scale-100');
	modalContenido?.classList.add('scale-95');
	resetEditor();
};

const { abrirConfirmacionBorrado } = inicializarConfirmacionBorrado({
	mostrarSnackbar,
	alEliminar: (tarjetaEliminada) => {
		if (tarjetaEliminada === tarjetaEnEdicion) cerrarModal();
	},
});

btnNuevo?.addEventListener('click', () => {
	resetEditor();
	abrirModal('Nuevo Registro');
});

btnCancelarModal?.addEventListener('click', cerrarModal);

modalOverlay?.addEventListener('click', (e) => {
	if (e.target === modalOverlay) cerrarModal();
});

// Delegación de eventos en las tarjetas: Editar y Borrar directos
contenedor?.addEventListener('click', (e) => {
	const target = e.target as HTMLElement;

	const btnEdit = target.closest<HTMLElement>('.btn-editar-tarjeta');
	if (btnEdit) {
		const tarjeta = btnEdit.closest<HTMLElement>('.tarjeta-registro');
		if (!tarjeta) return;

		tarjetaEnEdicion = tarjeta;

		const getSlot = (slot: string) =>
			tarjetaEnEdicion?.querySelector(`[data-slot="${slot}"]`)?.textContent?.trim() || '';

		const fechaTexto = getSlot('fecha');
		const fechaInput = document.querySelector<HTMLInputElement>('input[name="fecha"]');
		if (fechaInput && fechaTexto) {
			fechaInput.value = fechaTexto.split('/').reverse().join('-');
		}

		const inputDescripcion = document.getElementById('input-descripcion') as HTMLTextAreaElement | null;
		const inputPersona = document.getElementById('input-persona') as HTMLInputElement | null;
		const inputModelo = document.getElementById('input-modelo') as HTMLInputElement | null;
		const inputSerie = document.getElementById('input-serie') as HTMLInputElement | null;

		if (inputPersona) inputPersona.value = getSlot('persona');
		if (inputModelo) inputModelo.value = getSlot('marcaModelo');
		if (inputDescripcion) inputDescripcion.value = tarjeta.dataset.descripcion || '';
		if (inputSerie) inputSerie.value = getSlot('serie');

		setDropdownVal('sucursal', getSlot('sucursal'));
		setDropdownVal('area', getSlot('area'));
		setDropdownVal('tipoEquipo', getSlot('tipoEquipo'));
		setDropdownVal('tipoServicio', getSlot('tipoServicio'));
		setDropdownVal('estatus', getSlot('estatusTexto'));

		const imgExistente = tarjetaEnEdicion?.querySelector<HTMLImageElement>('[data-slot="evidencia"] img');
		if (imgExistente && imgExistente.src) {
			fotoActualDataUrl = imgExistente.src;
			if (imgPreview) imgPreview.src = fotoActualDataUrl;
			if (nombreFoto) nombreFoto.textContent = 'Foto adjunta';
			previewFotoBox?.classList.remove('hidden');
			previewFotoBox?.classList.add('flex');
		} else {
			limpiarFoto();
		}

		abrirModal('Editar Registro');
		return;
	}

	const btnDel = target.closest<HTMLElement>('.btn-borrar-tarjeta');
	if (btnDel) {
		const tarjeta = btnDel.closest<HTMLElement>('.tarjeta-registro');
		if (tarjeta) abrirConfirmacionBorrado(tarjeta);
	}
});

// Confirmar registro (Nuevo o Editado)
btnConfirmar?.addEventListener('click', async () => {
	const fechaRaw = document.querySelector<HTMLInputElement>('input[name="fecha"]')?.value || '';
	const fecha = fechaRaw ? fechaRaw.split('-').reverse().join('/') : '';

	const registro: RegistroBitacoraForm = {
		fecha,
		sucursal: getDropdownVal('sucursal'),
		area: getDropdownVal('area'),
		persona: (document.getElementById('input-persona') as HTMLInputElement | null)?.value.trim() || '',
		tipoEquipo: getDropdownVal('tipoEquipo'),
		marcaModelo: (document.getElementById('input-modelo') as HTMLInputElement | null)?.value.trim() || '',
		serie: (document.getElementById('input-serie') as HTMLInputElement | null)?.value.trim() || '',
		tipoServicio: getDropdownVal('tipoServicio'),
		estatus: getDropdownVal('estatus'),
	};

	const descripcion = (document.getElementById('input-descripcion') as HTMLTextAreaElement | null)?.value.trim() || '';

	if (Object.values(registro).some((valor) => !valor)) {
		mostrarSnackbar('Por favor completa todos los campos antes de confirmar.', 'error');
		return;
	}

	const eraNueva = !tarjetaEnEdicion;

	if (tarjetaEnEdicion) {
		const id = tarjetaEnEdicion.dataset.id || '';
		if (id) {
			actualizarRegistroDemo(id, {
				...registro,
				estatus: registro.estatus as RegistroDemo['estatus'],
				descripcion,
				evidenciaUrl: fotoActualDataUrl,
			});
		}

		llenarTarjeta(tarjetaEnEdicion, {
			registro,
			descripcion,
			fotoActualDataUrl,
			evidenciaUrl: fotoActualDataUrl,
			esNueva: false,
		});
		tarjetaEnEdicion = null;
		mostrarSnackbar('Tarjeta actualizada correctamente (Demo local).', 'editado');
	} else {
		const nuevoRegistro: RegistroDemo = {
			id: `demo-${Date.now()}`,
			...registro,
			estatus: registro.estatus as RegistroDemo['estatus'],
			descripcion,
			evidenciaUrl: fotoActualDataUrl,
			perfilTecnico: 'Invitado',
		};

		agregarRegistroDemo(nuevoRegistro);
		agregarTarjetaAlDom(nuevoRegistro, true);
		mostrarSnackbar('Tarjeta agregada en la Demo local.', 'exito');
	}

	window.dispatchEvent(new CustomEvent('actualizar-metricas'));
	if (eraNueva) {
		window.dispatchEvent(new CustomEvent('paginar-bitacora', { detail: { reiniciarPagina: true } }));
	}
	cerrarModal();
});

// Hidratación inicial, vaciado y restauración en localStorage (Modo Demo)
const estadoVacioDemo = document.getElementById('estado-vacio-demo');
const btnVaciarDemo = document.getElementById('btn-vaciar-demo');
const textoVaciarDemo = document.getElementById('texto-vaciar-demo');
const btnRestaurarDemo = document.getElementById('btn-restaurar-demo');

const actualizarEstadoVacioDemo = () => {
	const total = contenedor?.querySelectorAll('.tarjeta-registro').length || 0;
	estadoVacioDemo?.classList.toggle('hidden', total > 0);
	estadoVacioDemo?.classList.toggle('flex', total === 0);
	btnVaciarDemo?.classList.toggle('hidden', total === 0);
};

const agregarTarjetaAlDom = (reg: RegistroDemo, alInicio = false) => {
	const template = document.getElementById('template-registro') as HTMLTemplateElement | null;
	if (!template || !contenedor) return;

	const clone = template.content.cloneNode(true) as DocumentFragment;
	const tarjeta = clone.querySelector<HTMLElement>('.tarjeta-registro');
	if (tarjeta) {
		tarjeta.dataset.id = reg.id;
	}

	llenarTarjeta(clone, {
		registro: reg,
		descripcion: reg.descripcion || '',
		fotoActualDataUrl: reg.evidenciaUrl || '',
		evidenciaUrl: reg.evidenciaUrl || '',
		perfilTecnico: reg.perfilTecnico || 'Invitado',
		esNueva: true,
	});

	if (alInicio) {
		contenedor.prepend(clone);
	} else {
		contenedor.appendChild(clone);
	}
};

const renderizarListaDemo = (registros: RegistroDemo[]) => {
	contenedor?.querySelectorAll('.tarjeta-registro').forEach((el) => el.remove());
	registros.forEach((reg) => agregarTarjetaAlDom(reg, false));
	actualizarEstadoVacioDemo();
	window.dispatchEvent(new CustomEvent('actualizar-metricas'));
	window.dispatchEvent(new CustomEvent('paginar-bitacora', { detail: { reiniciarPagina: true } }));
};

let confirmandoVaciado = false;
let timerVaciado: number | undefined;

btnVaciarDemo?.addEventListener('click', () => {
	if (!confirmandoVaciado) {
		confirmandoVaciado = true;
		if (textoVaciarDemo) textoVaciarDemo.textContent = '¿Seguro?';
		btnVaciarDemo.classList.add('bg-rose-500', 'text-white');
		timerVaciado = window.setTimeout(() => {
			confirmandoVaciado = false;
			if (textoVaciarDemo) textoVaciarDemo.textContent = 'Vaciar todo';
			btnVaciarDemo.classList.remove('bg-rose-500', 'text-white');
		}, 3000);
		return;
	}

	if (timerVaciado) clearTimeout(timerVaciado);
	confirmandoVaciado = false;
	if (textoVaciarDemo) textoVaciarDemo.textContent = 'Vaciar todo';
	btnVaciarDemo.classList.remove('bg-rose-500', 'text-white');

	vaciarRegistrosDemo();
	renderizarListaDemo([]);
	mostrarSnackbar('Tabla y gráficas vaciadas correctamente.', 'exito');
});

btnRestaurarDemo?.addEventListener('click', () => {
	const iniciales = restaurarRegistrosDemo();
	renderizarListaDemo(iniciales);
	mostrarSnackbar('Registros de ejemplo restaurados.', 'exito');
});

window.addEventListener('actualizar-metricas', actualizarEstadoVacioDemo);

renderizarListaDemo(cargarRegistrosDemo());

export {};
