const botonesOrden = document.querySelectorAll<HTMLButtonElement>('.btn-ordenar');
const contenedor = document.getElementById('contenedor-registros');

let slotActivo = '';
let direccion: 'asc' | 'desc' = 'asc';

const valorOrdenable = (tarjeta: HTMLElement, slot: string) => {
	const texto = tarjeta.querySelector(`[data-slot="${slot}"]`)?.textContent?.trim() || '';
	// Si es fecha DD/MM/YYYY -> convertir a YYYYMMDD para orden cronológico real
	if (slot === 'fecha') {
		return texto.split('/').reverse().join('');
	}
	return texto;
};

const actualizarIconosOrden = () => {
	botonesOrden.forEach((btn) => {
		const esActivo = btn.dataset.ordenSlot === slotActivo;
		btn.classList.toggle('text-white', esActivo);

		btn.querySelector('[data-orden-icono="neutro"]')?.classList.toggle('hidden', esActivo);
		btn.querySelector('[data-orden-icono="asc"]')?.classList.toggle('hidden', !(esActivo && direccion === 'asc'));
		btn.querySelector('[data-orden-icono="desc"]')?.classList.toggle('hidden', !(esActivo && direccion === 'desc'));
	});
};

botonesOrden.forEach((btn) => {
	btn.addEventListener('click', () => {
		const slot = btn.dataset.ordenSlot || '';
		if (!slot || !contenedor) return;

		if (slotActivo === slot) {
			direccion = direccion === 'asc' ? 'desc' : 'asc';
		} else {
			slotActivo = slot;
			direccion = 'asc';
		}

		actualizarIconosOrden();

		const tarjetas = Array.from(contenedor.querySelectorAll<HTMLElement>('.tarjeta-registro'));
		tarjetas.sort((a, b) => {
			const valA = valorOrdenable(a, slot);
			const valB = valorOrdenable(b, slot);
			const comparacion = valA.localeCompare(valB, 'es', { sensitivity: 'base' });
			return direccion === 'asc' ? comparacion : -comparacion;
		});

		tarjetas.forEach((tarjeta) => contenedor.appendChild(tarjeta));
		window.dispatchEvent(new CustomEvent('paginar-bitacora', { detail: { reiniciarPagina: true } }));
	});
});

export {};
