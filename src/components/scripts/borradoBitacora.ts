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

	btnConfirmarBorrado?.addEventListener('click', async () => {
		if (!tarjetaAEliminar) return;

		const id = tarjetaAEliminar.dataset.id;
		if (id) {
			try {
				btnConfirmarBorrado.textContent = 'Eliminando...';
				const res = await fetch('/api/bitacora', {
					method: 'DELETE',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ id }),
				});
				if (!res.ok) {
					const err = await res.json();
					throw new Error(err.error || 'Error al eliminar');
				}
			} catch (err: any) {
				mostrarSnackbar(`Error: ${err.message}`, 'error');
				return;
			} finally {
				btnConfirmarBorrado.textContent = 'Eliminar';
			}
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
