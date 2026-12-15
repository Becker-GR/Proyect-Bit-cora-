import { inicializarConfirmacionBorrado, type MostrarSnackbarFn } from './borradoBitacora';
import { inicializarPopoverServicio } from './tiposServicioEditor';
import { llenarTarjeta, type RegistroBitacoraForm } from './tarjetaBitacoraDom';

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
const inputFoto = document.getElementById('input-foto') as HTMLInputElement | null;
const previewFotoBox = document.getElementById('preview-foto-box');
const imgPreview = document.getElementById('img-preview') as HTMLImageElement | null;
const nombreFoto = document.getElementById('nombre-foto');
const btnQuitarFoto = document.getElementById('btn-quitar-foto');
const btnVerPreview = document.getElementById('btn-ver-preview');
let fotoActualDataUrl: string = '';

const limpiarFoto = () => {
	fotoActualDataUrl = '';
	if (inputFoto) inputFoto.value = '';
	if (imgPreview) imgPreview.src = '';
	if (nombreFoto) nombreFoto.textContent = '';
	previewFotoBox?.classList.remove('flex');
	previewFotoBox?.classList.add('hidden');
};

inputFoto?.addEventListener('change', () => {
	const file = inputFoto.files?.[0];
	if (!file) return;

	const reader = new FileReader();
	reader.onload = (e) => {
		fotoActualDataUrl = (e.target?.result as string) || '';
		if (imgPreview) imgPreview.src = fotoActualDataUrl;
		if (nombreFoto) nombreFoto.textContent = file.name;
		previewFotoBox?.classList.remove('hidden');
		previewFotoBox?.classList.add('flex');
	};
	reader.readAsDataURL(file);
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

const { cerrarPopoverServicio } = inicializarPopoverServicio({
	onSeleccionarTipo: (nombre) => setDropdownVal('tipoServicio', nombre),
	mostrarSnackbar,
});

const resetEditor = () => {
	tarjetaEnEdicion = null;
	limpiarFoto();
	cerrarPopoverServicio();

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
		const getSlotOpcional = (slot: string) => {
			const el = tarjetaEnEdicion?.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
			if (!el || el.dataset.vacio === '1') return '';
			return el.textContent?.trim() || '';
		};

		const fechaTexto = getSlot('fecha');
		const fechaInput = document.querySelector<HTMLInputElement>('input[name="fecha"]');
		if (fechaInput && fechaTexto) {
			fechaInput.value = fechaTexto.split('/').reverse().join('-');
		}

		const inputDescripcion = document.getElementById('input-descripcion') as HTMLTextAreaElement | null;
		const inputPersona = document.getElementById('input-persona') as HTMLInputElement | null;
		const inputModelo = document.getElementById('input-modelo') as HTMLInputElement | null;
		const inputSerie = document.getElementById('input-serie') as HTMLInputElement | null;

		if (inputPersona) inputPersona.value = getSlotOpcional('persona');
		if (inputModelo) inputModelo.value = getSlot('marcaModelo');
		if (inputDescripcion) inputDescripcion.value = tarjeta.dataset.descripcion || '';
		if (inputSerie) inputSerie.value = getSlotOpcional('serie');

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

	const camposObligatorios = [
		registro.fecha,
		registro.sucursal,
		registro.area,
		registro.tipoEquipo,
		registro.marcaModelo,
		registro.tipoServicio,
		registro.estatus,
	];

	if (camposObligatorios.some((valor) => !valor)) {
		mostrarSnackbar('Por favor completa los campos obligatorios antes de confirmar.', 'error');
		return;
	}

	const formData = new FormData();
	formData.append('fecha', registro.fecha);
	formData.append('sucursal', registro.sucursal);
	formData.append('area', registro.area);
	formData.append('persona', registro.persona);
	formData.append('descripcion', descripcion);
	formData.append('tipoEquipo', registro.tipoEquipo);
	formData.append('marcaModelo', registro.marcaModelo);
	formData.append('serie', registro.serie);
	formData.append('tipoServicio', registro.tipoServicio);
	formData.append('estatus', registro.estatus);

	const archivoFoto = inputFoto?.files?.[0];
	if (archivoFoto) {
		formData.append('foto', archivoFoto);
	} else if (tarjetaEnEdicion && !fotoActualDataUrl) {
		formData.append('eliminarFoto', 'true');
	}

	const btnTextoOriginal = btnConfirmar.innerHTML;
	btnConfirmar.textContent = 'Guardando...';
	btnConfirmar.style.pointerEvents = 'none';

	try {
		if (tarjetaEnEdicion) {
			const id = tarjetaEnEdicion.dataset.id;
			if (id) formData.append('id', id);

			const res = await fetch('/api/bitacora', { method: 'PUT', body: formData });
			const resData = await res.json();
			if (!res.ok) throw new Error(resData.error || 'Error al actualizar');

			llenarTarjeta(tarjetaEnEdicion, {
				registro,
				descripcion,
				fotoActualDataUrl,
				evidenciaUrl: resData.data?.evidencia_url,
				perfilTecnico: resData.data?.perfil_tecnico,
				esNueva: false,
			});
			tarjetaEnEdicion = null;
			mostrarSnackbar('Tarjeta actualizada correctamente.', 'editado');
		} else {
			const res = await fetch('/api/bitacora', { method: 'POST', body: formData });
			const resData = await res.json();
			if (!res.ok) throw new Error(resData.error || 'Error al guardar');

			const template = document.getElementById('template-registro') as HTMLTemplateElement | null;
			if (template && contenedor) {
				const clone = template.content.cloneNode(true) as DocumentFragment;
				const tarjeta = clone.querySelector<HTMLElement>('.tarjeta-registro');
				if (tarjeta && resData.data?.id) {
					tarjeta.dataset.id = resData.data.id.toString();
				}
				llenarTarjeta(clone, {
					registro,
					descripcion,
					fotoActualDataUrl,
					evidenciaUrl: resData.data?.evidencia_url,
					perfilTecnico: resData.data?.perfil_tecnico,
					esNueva: true,
				});
				contenedor.prepend(clone);
				mostrarSnackbar('Tarjeta guardada correctamente en Supabase.', 'exito');
			}
		}

		window.dispatchEvent(new CustomEvent('actualizar-metricas'));
		if (!formData.has('id')) {
			window.dispatchEvent(new CustomEvent('paginar-bitacora', { detail: { reiniciarPagina: true } }));
		}
		cerrarModal();
	} catch (err: any) {
		mostrarSnackbar(`Error: ${err.message}`, 'error');
	} finally {
		btnConfirmar.innerHTML = btnTextoOriginal;
		btnConfirmar.style.pointerEvents = 'auto';
	}
});

export {};
