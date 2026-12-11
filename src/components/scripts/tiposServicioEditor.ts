import type { MostrarSnackbarFn } from './borradoBitacora';

interface ConfigPopoverServicio {
	onSeleccionarTipo: (nombre: string) => void;
	mostrarSnackbar: MostrarSnackbarFn;
}

/**
 * Inicializa el botón flotante para crear nuevos tipos de servicio y sincronizarlos con el filtro.
 */
export const inicializarPopoverServicio = ({
	onSeleccionarTipo,
	mostrarSnackbar,
}: ConfigPopoverServicio) => {
	const btnAbrirNuevoServicio = document.getElementById('btn-abrir-nuevo-servicio');
	const popoverNuevoServicio = document.getElementById('popover-nuevo-servicio');
	const inputNuevoServicio = document.getElementById('input-nuevo-servicio') as HTMLInputElement | null;
	const btnCancelarNuevoServicio = document.getElementById('btn-cancelar-nuevo-servicio');
	const btnGuardarNuevoServicio = document.getElementById('btn-guardar-nuevo-servicio') as HTMLButtonElement | null;
	const listaOpcionesServicio = document.getElementById('opciones-tipo-servicio');

	const cerrarPopoverServicio = () => {
		popoverNuevoServicio?.classList.add('hidden');
		popoverNuevoServicio?.classList.remove('flex');
		if (inputNuevoServicio) inputNuevoServicio.value = '';
	};

	btnAbrirNuevoServicio?.addEventListener('click', (e) => {
		e.stopPropagation();
		const abierto = popoverNuevoServicio?.classList.contains('flex');
		if (abierto) {
			cerrarPopoverServicio();
		} else {
			popoverNuevoServicio?.classList.remove('hidden');
			popoverNuevoServicio?.classList.add('flex');
			setTimeout(() => inputNuevoServicio?.focus(), 50);
		}
	});

	btnCancelarNuevoServicio?.addEventListener('click', cerrarPopoverServicio);

	document.addEventListener('click', (e) => {
		if (
			e.target instanceof Node &&
			popoverNuevoServicio?.classList.contains('flex') &&
			!popoverNuevoServicio.contains(e.target) &&
			!btnAbrirNuevoServicio?.contains(e.target)
		) {
			cerrarPopoverServicio();
		}
	});

	const guardarNuevoServicio = async () => {
		const nombre = inputNuevoServicio?.value.trim().replace(/\s+/g, ' ') || '';
		if (nombre.length < 3) {
			mostrarSnackbar('Escribe al menos 3 caracteres para el tipo de servicio.', 'error');
			return;
		}

		if (btnGuardarNuevoServicio) {
			btnGuardarNuevoServicio.disabled = true;
			btnGuardarNuevoServicio.textContent = '...';
		}

		try {
			const res = await fetch('/api/tipos-servicio', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ nombre }),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(data.error || 'No se pudo agregar el tipo de servicio');

			const nombreFinal: string = data.tipo?.nombre || nombre;

			if (listaOpcionesServicio) {
				const opt = document.createElement('button');
				opt.type = 'button';
				opt.className =
					'w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-tema/20 hover:text-tema transition-colors cursor-pointer dropdown-option';
				opt.dataset.value = nombreFinal;
				opt.textContent = nombreFinal;
				listaOpcionesServicio.appendChild(opt);
			}

			onSeleccionarTipo(nombreFinal);
			window.dispatchEvent(new CustomEvent('nuevo-tipo-servicio', { detail: { nombre: nombreFinal } }));
			cerrarPopoverServicio();
			mostrarSnackbar(`"${nombreFinal}" agregado a Tipos de Servicio.`, 'exito');
		} catch (err: any) {
			mostrarSnackbar(err.message || 'Error al agregar tipo de servicio.', 'error');
		} finally {
			if (btnGuardarNuevoServicio) {
				btnGuardarNuevoServicio.disabled = false;
				btnGuardarNuevoServicio.textContent = 'Agregar';
			}
		}
	};

	btnGuardarNuevoServicio?.addEventListener('click', guardarNuevoServicio);

	inputNuevoServicio?.addEventListener('keydown', (e) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			guardarNuevoServicio();
		} else if (e.key === 'Escape') {
			cerrarPopoverServicio();
		}
	});

	return { cerrarPopoverServicio };
};
