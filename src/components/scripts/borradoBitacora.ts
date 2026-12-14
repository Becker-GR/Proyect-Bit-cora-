import { eliminarRegistroDemo } from './demoStorage';

export type MostrarSnackbarFn = (mensaje: string, tipo?: 'exito' | 'editado' | 'error') => void;

interface ConfigBorrado {
	mostrarSnackbar: MostrarSnackbarFn;
	alEliminar?: (tarjeta: HTMLElement) => void;
}

/**
 * Inicializa el modal de confirmación y la eliminación en servidor para tarjetas de bitácora.
 */
export const inicializarConfirmacionBorrado = ({ mostrarSnackbar, alEliminar }: ConfigBorrado) => {
	const confirmarBorrado = document.getElementById('confirmar-borrado');
	const confirmarBorradoContenido = document.getElementById('confirmar-borrado-contenido');
	const btnCancelarBorrado = document.getElementById('btn-cancelar-borrado');
	const btnConfirmarBorrado = document.getElementById('btn-confirmar-borrado');
	let tarjetaAEliminar: HTMLElement | null = null;

	const abrirConfirmacionBorrado = (tarjeta: HTMLElement) => {
		tarjetaAEliminar?.classList.remove('ring-2', 'ring-rose-400/70');
		tarjetaAEliminar = tarjeta;
		tarjetaAEliminar.classList.add('ring-2', 'ring-rose-400/70');

		confirmarBorrado?.classList.remove('opacity-0', 'pointer-events-none');
		confirmarBorrado?.classList.add('opacity-100');
		confirmarBorradoContenido?.classList.remove('scale-95');
		confirmarBorradoContenido?.classList.add('scale-100');
	};

	const cerrarConfirmacionBorrado = () => {
		tarjetaAEliminar?.classList.remove('ring-2', 'ring-rose-400/70');
		tarjetaAEliminar = null;

		confirmarBorrado?.classList.remove('opacity-100');
		confirmarBorrado?.classList.add('opacity-0', 'pointer-events-none');
		confirmarBorradoContenido?.classList.remove('scale-100');
		confirmarBorradoContenido?.classList.add('scale-95');
	};

	confirmarBorrado?.addEventListener('click', (e) => {
		if (e.target === confirmarBorrado) cerrarConfirmacionBorrado();
	});

	btnCancelarBorrado?.addEventListener('click', cerrarConfirmacionBorrado);

	btnConfirmarBorrado?.addEventListener('click', () => {
		if (!tarjetaAEliminar) return;

		const id = tarjetaAEliminar.dataset.id;
		if (id) {
			eliminarRegistroDemo(id);
		}

		const tarjetaEliminada = tarjetaAEliminar;
		alEliminar?.(tarjetaEliminada);
		tarjetaEliminada.remove();
		cerrarConfirmacionBorrado();
		window.dispatchEvent(new CustomEvent('actualizar-metricas'));
		mostrarSnackbar('Tarjeta eliminada correctamente.', 'exito');
	});

	return { abrirConfirmacionBorrado };
};
