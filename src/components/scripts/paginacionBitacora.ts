const TAMANO_PAGINA = 5;

const contenedor = document.getElementById('contenedor-registros');
const barraPaginacion = document.getElementById('paginacion-bitacora');
const infoEl = document.getElementById('paginacion-info');
const numerosEl = document.getElementById('paginacion-numeros');
const btnAnterior = document.getElementById('btn-pag-anterior') as HTMLButtonElement | null;
const btnSiguiente = document.getElementById('btn-pag-siguiente') as HTMLButtonElement | null;

let paginaActual = 1;

const obtenerPaginasVisibles = (actual: number, total: number): Array<number | '...'> => {
	if (total <= 7) {
		return Array.from({ length: total }, (_, i) => i + 1);
	}

	const paginas: Array<number | '...'> = [1];
	if (actual > 3) paginas.push('...');

	const inicio = Math.max(2, actual - 1);
	const fin = Math.min(total - 1, actual + 1);
	for (let i = inicio; i <= fin; i++) {
		paginas.push(i);
	}

	if (actual < total - 2) paginas.push('...');
	paginas.push(total);
	return paginas;
};

const renderizarPagina = (nuevaPagina?: number) => {
	if (!contenedor || !barraPaginacion) return;

	if (typeof nuevaPagina === 'number') {
		paginaActual = nuevaPagina;
	}

	const todas = Array.from(contenedor.querySelectorAll<HTMLElement>('.tarjeta-registro'));
	const coincidentes = todas.filter((t) => t.dataset.ocultaFiltro !== 'true');
	const total = coincidentes.length;

	if (total === 0) {
		todas.forEach((t) => t.classList.add('hidden'));
		barraPaginacion.classList.add('hidden');
		barraPaginacion.classList.remove('flex');
		return;
	}

	const totalPaginas = Math.max(1, Math.ceil(total / TAMANO_PAGINA));
	paginaActual = Math.min(Math.max(1, paginaActual), totalPaginas);

	const inicio = (paginaActual - 1) * TAMANO_PAGINA;
	const fin = inicio + TAMANO_PAGINA;
	const visiblesEnPagina = new Set(coincidentes.slice(inicio, fin));

	todas.forEach((tarjeta) => {
		tarjeta.classList.toggle('hidden', !visiblesEnPagina.has(tarjeta));
	});

	barraPaginacion.classList.remove('hidden');
	barraPaginacion.classList.add('flex');

	if (infoEl) {
		infoEl.textContent = `Mostrando ${inicio + 1}–${Math.min(fin, total)} de ${total} ${
			total === 1 ? 'registro' : 'registros'
		}`;
	}

	if (btnAnterior) btnAnterior.disabled = paginaActual <= 1;
	if (btnSiguiente) btnSiguiente.disabled = paginaActual >= totalPaginas;

	if (numerosEl) {
		numerosEl.innerHTML = '';
		obtenerPaginasVisibles(paginaActual, totalPaginas).forEach((item) => {
			if (item === '...') {
				const puntos = document.createElement('span');
				puntos.className = 'px-1.5 text-slate-400';
				puntos.textContent = '...';
				numerosEl.appendChild(puntos);
				return;
			}

			const esActiva = item === paginaActual;
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.textContent = String(item);
			btn.className = esActiva
				? 'min-w-7 h-7 px-2 rounded-lg bg-tema text-tema-fondo border border-tema font-bold text-xs cursor-default shadow-sm shadow-tema/20'
				: 'min-w-7 h-7 px-2 rounded-lg border border-tema/30 bg-tema-fondo/60 text-slate-300 hover:border-tema hover:text-tema text-xs font-medium transition-colors cursor-pointer';
			btn.setAttribute('aria-label', `Página ${item}`);
			if (esActiva) btn.setAttribute('aria-current', 'page');

			btn.addEventListener('click', () => {
				if (item !== paginaActual) renderizarPagina(item);
			});

			numerosEl.appendChild(btn);
		});
	}
};

btnAnterior?.addEventListener('click', () => {
	if (paginaActual > 1) renderizarPagina(paginaActual - 1);
});

btnSiguiente?.addEventListener('click', () => {
	renderizarPagina(paginaActual + 1);
});

window.addEventListener('paginar-bitacora', (e: Event) => {
	const reiniciar = Boolean((e as CustomEvent<{ reiniciarPagina?: boolean }>).detail?.reiniciarPagina);
	renderizarPagina(reiniciar ? 1 : paginaActual);
});

renderizarPagina(1);

export {};
