import {
	MESES_ES,
	construirTextosAutomaticos,
	contarEvidencias,
	formatearUbicacion,
	normalizarEstatus,
	obtenerClaveMes,
	obtenerPeriodoDeClaveMes,
	ordenarRegistrosPorFecha,
	type RegistroReporte,
} from '../../lib/reporteWordResumen';

const mostrarSnackbar = (mensaje: string, tipo: 'exito' | 'error' | 'editado' = 'exito') => {
	window.dispatchEvent(new CustomEvent('mostrar-snackbar', { detail: { mensaje, tipo } }));
};

const normalizar = (texto: string) =>
	texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const ESTILO_BADGE_ESTATUS: Record<'concluido' | 'en_proceso' | 'pendiente', string> = {
	concluido: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300',
	en_proceso: 'border-indigo-400/40 bg-indigo-400/10 text-indigo-300',
	pendiente: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
};

const leerRegistrosDeTabla = (): RegistroReporte[] => {
	const tarjetas = document.querySelectorAll<HTMLElement>('#contenedor-registros .tarjeta-registro');
	const lista: RegistroReporte[] = [];

	tarjetas.forEach((tarjeta) => {
		const id = (tarjeta.dataset.id || '').trim();
		if (!id) return;

		const getSlot = (slot: string) =>
			tarjeta.querySelector<HTMLElement>(`[data-slot="${slot}"]`)?.textContent?.trim() || '';
		const getSlotOpcional = (slot: string) => {
			const el = tarjeta.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
			if (!el || el.dataset.vacio === '1') return '';
			return el.textContent?.trim() || '';
		};

		lista.push({
			id,
			fecha: getSlot('fecha'),
			sucursal: getSlot('sucursal'),
			area: getSlot('area'),
			trabajador_asignado: getSlotOpcional('persona'),
			tipo_equipo: getSlot('tipoEquipo'),
			marca_modelo: getSlot('marcaModelo'),
			num_serie: getSlotOpcional('serie'),
			tipo_servicio: getSlot('tipoServicio'),
			estatus: getSlot('estatusTexto'),
			descripcion: (tarjeta.dataset.descripcion || '').trim(),
			perfil_tecnico: getSlot('perfilTecnico'),
			evidencia_url: (tarjeta.dataset.evidencia1 || '').trim(),
			evidencia_url_2: (tarjeta.dataset.evidencia2 || '').trim(),
		});
	});

	return ordenarRegistrosPorFecha(lista);
};

const inicializarModalReporteWord = () => {
	const modal = document.getElementById('modal-reporte-word');
	const modalContenido = document.getElementById('modal-reporte-word-contenido');
	const btnAbrir = document.getElementById('btn-abrir-reporte-word');
	const btnCerrar = document.getElementById('rw-btn-cerrar');
	const btnCancelar = document.getElementById('rw-btn-cancelar');
	const btnCerrarSidebar = document.getElementById('btn-cerrar-sidebar-izq');

	const tabs = document.querySelectorAll<HTMLButtonElement>('.rw-tab');
	const panelRegistros = document.getElementById('rw-panel-registros');
	const panelContenido = document.getElementById('rw-panel-contenido');

	const filtroMes = document.getElementById('rw-filtro-mes') as HTMLSelectElement | null;
	const filtroSucursal = document.getElementById('rw-filtro-sucursal') as HTMLSelectElement | null;
	const filtroEstatus = document.getElementById('rw-filtro-estatus') as HTMLSelectElement | null;
	const inputBuscar = document.getElementById('rw-buscar') as HTMLInputElement | null;

	const listaEl = document.getElementById('rw-lista-registros');
	const listaVacia = document.getElementById('rw-lista-vacia');
	const contadorEl = document.getElementById('rw-contador');
	const resumenFooter = document.getElementById('rw-resumen-footer');

	const btnSelVisibles = document.getElementById('rw-btn-sel-visibles');
	const btnLimpiar = document.getElementById('rw-btn-limpiar');
	const btnRegenerar = document.getElementById('rw-btn-regenerar');
	const btnGenerar = document.getElementById('rw-btn-generar') as HTMLButtonElement | null;
	const textoGenerar = document.getElementById('rw-texto-generar');

	const inputEmpresa = document.getElementById('rw-empresa') as HTMLInputElement | null;
	const inputAutor = document.getElementById('rw-autor') as HTMLInputElement | null;
	const inputArea = document.getElementById('rw-area') as HTMLInputElement | null;
	const inputPeriodo = document.getElementById('rw-periodo') as HTMLInputElement | null;
	const textareaResumen = document.getElementById('rw-resumen') as HTMLTextAreaElement | null;
	const textareaDiagnostico = document.getElementById('rw-diagnostico') as HTMLTextAreaElement | null;
	const textareaConclusion = document.getElementById('rw-conclusion') as HTMLTextAreaElement | null;

	if (!modal || !btnAbrir) return;

	let todosRegistros: RegistroReporte[] = [];
	let registrosVisibles: RegistroReporte[] = [];
	const seleccionados = new Set<string>();
	let textosEditadosManual = false;
	let periodoEditadoManual = false;

	const cambiarTab = (tabDestino: 'registros' | 'contenido') => {
		const esRegistros = tabDestino === 'registros';
		panelRegistros?.classList.toggle('hidden', !esRegistros);
		panelRegistros?.classList.toggle('flex', esRegistros);
		panelContenido?.classList.toggle('hidden', esRegistros);
		panelContenido?.classList.toggle('flex', !esRegistros);

		tabs.forEach((tab) => {
			const activo = tab.dataset.rwTab === tabDestino;
			tab.classList.toggle('border-tema', activo);
			tab.classList.toggle('bg-tema/15', activo);
			tab.classList.toggle('text-tema', activo);
			tab.classList.toggle('font-bold', activo);
			tab.classList.toggle('border-tema/30', !activo);
			tab.classList.toggle('bg-slate-950/30', !activo);
			tab.classList.toggle('text-slate-300', !activo);
			tab.classList.toggle('font-semibold', !activo);
		});

		if (!esRegistros) {
			actualizarTextosAuto(false);
		}
	};

	const obtenerRegistrosSeleccionados = () =>
		todosRegistros.filter((reg) => seleccionados.has(String(reg.id)));

	const calcularPeriodoSeleccion = (items: RegistroReporte[]) => {
		const claveFiltro = filtroMes?.value || '';
		if (claveFiltro) {
			return obtenerPeriodoDeClaveMes(claveFiltro);
		}

		const clavesUnicas = Array.from(new Set(items.map((r) => obtenerClaveMes(r.fecha)).filter(Boolean)));
		if (clavesUnicas.length === 1) {
			return obtenerPeriodoDeClaveMes(clavesUnicas[0]);
		}

		return obtenerPeriodoDeClaveMes('');
	};

	const actualizarTextosAuto = (forzar: boolean) => {
		const elegidos = obtenerRegistrosSeleccionados();
		const periodoInfo = calcularPeriodoSeleccion(elegidos);

		if (inputPeriodo && (forzar || !periodoEditadoManual)) {
			inputPeriodo.value = periodoInfo.periodoDetalle;
		}

		if (forzar || !textosEditadosManual) {
			const auto = construirTextosAutomaticos(elegidos, periodoInfo.periodoCorto);
			if (textareaResumen) textareaResumen.value = auto.resumenGeneral;
			if (textareaDiagnostico) textareaDiagnostico.value = auto.diagnosticoFallas;
			if (textareaConclusion) textareaConclusion.value = auto.conclusion;
			if (forzar) {
				textosEditadosManual = false;
				periodoEditadoManual = false;
			}
		}
	};

	const actualizarContadores = () => {
		const elegidos = obtenerRegistrosSeleccionados();
		const total = elegidos.length;
		const totalFotos = elegidos.reduce((acc, r) => acc + contarEvidencias(r), 0);

		if (contadorEl) {
			contadorEl.textContent = `${total} ${total === 1 ? 'registro seleccionado' : 'registros seleccionados'}`;
		}
		if (resumenFooter) {
			resumenFooter.textContent = `${total} ${total === 1 ? 'registro' : 'registros'} • ${totalFotos} ${totalFotos === 1 ? 'evidencia' : 'evidencias'}`;
		}
		if (btnGenerar) {
			btnGenerar.disabled = total === 0;
		}
	};

	const poblarFiltroMeses = () => {
		if (!filtroMes) return;
		const valorPrevio = filtroMes.value;
		const claves = Array.from(new Set(todosRegistros.map((r) => obtenerClaveMes(r.fecha)).filter(Boolean))).sort(
			(a, b) => b.localeCompare(a)
		);

		filtroMes.innerHTML = '';
		const optTodos = document.createElement('option');
		optTodos.value = '';
		optTodos.textContent = 'Todos los meses';
		filtroMes.appendChild(optTodos);

		claves.forEach((clave) => {
			const [anio, mes] = clave.split('-');
			const nombreMes = MESES_ES[Number(mes) - 1] || mes;
			const opt = document.createElement('option');
			opt.value = clave;
			opt.textContent = `${nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)} ${anio}`;
			filtroMes.appendChild(opt);
		});

		if (valorPrevio && claves.includes(valorPrevio)) {
			filtroMes.value = valorPrevio;
		}
	};

	const crearFilaCheckbox = (reg: RegistroReporte) => {
		const id = String(reg.id);
		const estaMarcado = seleccionados.has(id);
		const fotos = contarEvidencias(reg);
		const estClave = normalizarEstatus(reg.estatus);

		const label = document.createElement('label');
		label.className = `flex items-center gap-3 px-3 py-2 rounded-xl border transition-colors cursor-pointer select-none ${
			estaMarcado
				? 'border-tema/70 bg-tema/12'
				: 'border-tema/25 bg-slate-950/35 hover:border-tema/50'
		}`;

		const checkbox = document.createElement('input');
		checkbox.type = 'checkbox';
		checkbox.checked = estaMarcado;
		checkbox.className = 'w-4 h-4 accent-teal-400 rounded shrink-0 cursor-pointer';
		checkbox.addEventListener('change', () => {
			if (checkbox.checked) seleccionados.add(id);
			else seleccionados.delete(id);

			label.classList.toggle('border-tema/70', checkbox.checked);
			label.classList.toggle('bg-tema/12', checkbox.checked);
			label.classList.toggle('border-tema/25', !checkbox.checked);
			label.classList.toggle('bg-slate-950/35', !checkbox.checked);

			actualizarContadores();
			actualizarTextosAuto(false);
		});

		const info = document.createElement('div');
		info.className = 'min-w-0 flex-1';

		const linea1 = document.createElement('div');
		linea1.className = 'flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs';

		const fechaEl = document.createElement('span');
		fechaEl.className = 'font-bold text-tema shrink-0';
		fechaEl.textContent = reg.fecha || 'Sin fecha';

		const sep = document.createElement('span');
		sep.className = 'text-slate-500';
		sep.textContent = '|';

		const equipoEl = document.createElement('span');
		equipoEl.className = 'font-semibold text-white truncate';
		equipoEl.textContent = reg.marca_modelo || reg.tipo_equipo || 'Equipo';

		linea1.append(fechaEl, sep, equipoEl);

		const linea2 = document.createElement('p');
		linea2.className = 'text-[11px] text-slate-300 truncate mt-0.5';
		linea2.textContent = `${formatearUbicacion(reg.area, reg.sucursal)} • ${reg.tipo_servicio || 'Servicio técnico'}`;

		info.append(linea1, linea2);

		const metaDerecha = document.createElement('div');
		metaDerecha.className = 'flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0';

		const badgeFotos = document.createElement('span');
		badgeFotos.className = `px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
			fotos === 2
				? 'border-sky-400/40 bg-sky-400/10 text-sky-300'
				: fotos === 1
				? 'border-slate-400/35 bg-slate-400/10 text-slate-200'
				: 'border-white/10 bg-white/5 text-slate-400'
		}`;
		badgeFotos.textContent = fotos === 0 ? 'Sin fotos' : `${fotos} ${fotos === 1 ? 'foto' : 'fotos'}`;

		const badgeEstatus = document.createElement('span');
		badgeEstatus.className = `px-2 py-0.5 rounded-full text-[10px] font-bold border ${ESTILO_BADGE_ESTATUS[estClave]}`;
		badgeEstatus.textContent = reg.estatus || 'Pendiente';

		metaDerecha.append(badgeFotos, badgeEstatus);
		label.append(checkbox, info, metaDerecha);
		return label;
	};

	const renderizarLista = () => {
		if (!listaEl) return;

		const mesVal = filtroMes?.value || '';
		const sucVal = normalizar(filtroSucursal?.value || '');
		const estVal = filtroEstatus?.value || '';
		const termVal = normalizar(inputBuscar?.value || '');

		registrosVisibles = todosRegistros.filter((reg) => {
			if (mesVal && obtenerClaveMes(reg.fecha) !== mesVal) return false;
			if (sucVal && !normalizar(reg.sucursal || '').includes(sucVal)) return false;
			if (estVal && normalizarEstatus(reg.estatus) !== estVal) return false;
			if (termVal) {
				const haystack = normalizar(
					[
						reg.fecha,
						reg.marca_modelo,
						reg.tipo_equipo,
						reg.num_serie,
						reg.area,
						reg.sucursal,
						reg.trabajador_asignado,
						reg.tipo_servicio,
						reg.descripcion,
					].join(' ')
				);
				if (!haystack.includes(termVal)) return false;
			}
			return true;
		});

		listaEl.innerHTML = '';
		registrosVisibles.forEach((reg) => listaEl.appendChild(crearFilaCheckbox(reg)));
		listaVacia?.classList.toggle('hidden', registrosVisibles.length > 0);
		actualizarContadores();
	};

	const abrirModal = () => {
		if (window.innerWidth < 1024) {
			btnCerrarSidebar?.click();
		}

		todosRegistros = leerRegistrosDeTabla();
		seleccionados.clear();
		textosEditadosManual = false;
		periodoEditadoManual = false;
		if (inputBuscar) inputBuscar.value = '';
		if (filtroSucursal) filtroSucursal.value = '';
		if (filtroEstatus) filtroEstatus.value = '';

		poblarFiltroMeses();
		renderizarLista();
		actualizarTextosAuto(true);
		cambiarTab('registros');

		modal.setAttribute('aria-hidden', 'false');
		modal.classList.remove('opacity-0', 'pointer-events-none');
		modal.classList.add('opacity-100');
		modalContenido?.classList.remove('scale-95');
		modalContenido?.classList.add('scale-100');
	};

	const cerrarModal = () => {
		modal.setAttribute('aria-hidden', 'true');
		modal.classList.remove('opacity-100');
		modal.classList.add('opacity-0', 'pointer-events-none');
		modalContenido?.classList.remove('scale-100');
		modalContenido?.classList.add('scale-95');
	};

	btnAbrir.addEventListener('click', abrirModal);
	btnCerrar?.addEventListener('click', cerrarModal);
	btnCancelar?.addEventListener('click', cerrarModal);

	modal.addEventListener('click', (e) => {
		if (e.target === modal) cerrarModal();
	});

	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && modal.classList.contains('opacity-100')) {
			cerrarModal();
		}
	});

	tabs.forEach((tab) => {
		tab.addEventListener('click', () => {
			const destino = tab.dataset.rwTab === 'contenido' ? 'contenido' : 'registros';
			cambiarTab(destino);
		});
	});

	[filtroMes, filtroSucursal, filtroEstatus].forEach((el) => {
		el?.addEventListener('change', () => {
			renderizarLista();
			actualizarTextosAuto(false);
		});
	});
	inputBuscar?.addEventListener('input', renderizarLista);

	btnSelVisibles?.addEventListener('click', () => {
		registrosVisibles.forEach((r) => seleccionados.add(String(r.id)));
		renderizarLista();
		actualizarTextosAuto(false);
	});

	btnLimpiar?.addEventListener('click', () => {
		seleccionados.clear();
		renderizarLista();
		actualizarTextosAuto(false);
	});

	[textareaResumen, textareaDiagnostico, textareaConclusion].forEach((el) => {
		el?.addEventListener('input', () => {
			textosEditadosManual = true;
		});
	});
	inputPeriodo?.addEventListener('input', () => {
		periodoEditadoManual = true;
	});

	btnRegenerar?.addEventListener('click', () => {
		actualizarTextosAuto(true);
		mostrarSnackbar('Textos del reporte regenerados con la selección actual.', 'exito');
	});

	btnGenerar?.addEventListener('click', async () => {
		const elegidos = obtenerRegistrosSeleccionados();
		if (elegidos.length === 0) {
			mostrarSnackbar('Selecciona al menos un registro para exportar.', 'error');
			return;
		}

		const periodoInfo = calcularPeriodoSeleccion(elegidos);
		const textoOriginal = textoGenerar?.textContent || 'Generar Word (.docx)';
		btnGenerar.disabled = true;
		if (textoGenerar) textoGenerar.textContent = 'Generando...';

		try {
			const res = await fetch('/api/reporte-word', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					ids: elegidos.map((r) => String(r.id)),
					empresa: inputEmpresa?.value.trim() || 'Aceros Medina',
					autor: inputAutor?.value.trim() || '',
					area: inputArea?.value.trim() || 'Soporte Técnico / Sistemas (TI)',
					periodoTitulo: periodoInfo.periodoTitulo,
					periodoDetalle: inputPeriodo?.value.trim() || periodoInfo.periodoDetalle,
					anioFooter: periodoInfo.anioFooter,
					resumenGeneral: textareaResumen?.value.trim() || '',
					diagnosticoFallas: textareaDiagnostico?.value.trim() || '',
					conclusion: textareaConclusion?.value.trim() || '',
				}),
			});

			if (!res.ok) {
				const errData = await res.json().catch(() => null);
				throw new Error(errData?.error || 'No se pudo generar el archivo Word.');
			}

			const blob = await res.blob();
			const disposicion = res.headers.get('Content-Disposition') || '';
			const matchNombre = disposicion.match(/filename="([^"]+)"/i);
			const nombreArchivo = matchNombre?.[1] || 'Reporte-Mensual.docx';

			const urlDescarga = URL.createObjectURL(blob);
			const enlace = document.createElement('a');
			enlace.href = urlDescarga;
			enlace.download = nombreArchivo;
			document.body.appendChild(enlace);
			enlace.click();
			enlace.remove();
			setTimeout(() => URL.revokeObjectURL(urlDescarga), 2000);

			mostrarSnackbar(`Reporte descargado: ${nombreArchivo}`, 'exito');
			cerrarModal();
		} catch (err: any) {
			mostrarSnackbar(`Error: ${err?.message || 'Fallo al exportar.'}`, 'error');
		} finally {
			if (textoGenerar) textoGenerar.textContent = textoOriginal;
			actualizarContadores();
		}
	});
};

inicializarModalReporteWord();
