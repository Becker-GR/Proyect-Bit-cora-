export interface RegistroReporte {
	id: string | number;
	fecha: string;
	sucursal?: string | null;
	area?: string | null;
	trabajador_asignado?: string | null;
	tipo_equipo?: string | null;
	marca_modelo?: string | null;
	num_serie?: string | null;
	tipo_servicio?: string | null;
	estatus?: string | null;
	descripcion?: string | null;
	perfil_tecnico?: string | null;
	evidencia_url?: string | null;
	evidencia_url_2?: string | null;
}

export interface FilaActividad {
	tipo: string;
	cantidad: number;
	descripcion: string;
	estatusResumen: string;
}

export interface TextosReporte {
	resumenGeneral: string;
	diagnosticoFallas: string;
	conclusion: string;
}

export interface DatosReporteWord {
	ids: string[];
	empresa: string;
	autor: string;
	area: string;
	periodoTitulo: string;
	periodoDetalle: string;
	anioFooter: string;
	resumenGeneral: string;
	diagnosticoFallas: string;
	conclusion: string;
}

export const MESES_ES = [
	'enero',
	'febrero',
	'marzo',
	'abril',
	'mayo',
	'junio',
	'julio',
	'agosto',
	'septiembre',
	'octubre',
	'noviembre',
	'diciembre',
];

const capitalizar = (texto: string) =>
	texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : '';

const unirListaNatural = (items: string[]): string => {
	const limpios = items.map((s) => s.trim()).filter(Boolean);
	if (limpios.length === 0) return '';
	if (limpios.length === 1) return limpios[0];
	if (limpios.length === 2) return `${limpios[0]} y ${limpios[1]}`;
	return `${limpios.slice(0, -1).join(', ')} y ${limpios[limpios.length - 1]}`;
};

export const parsearFechaBitacora = (fechaStr?: string | null): Date | null => {
	const limpia = (fechaStr || '').trim();
	if (!limpia) return null;

	const partesDMY = limpia.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
	if (partesDMY) {
		const dia = Number(partesDMY[1]);
		const mes = Number(partesDMY[2]);
		const anio = Number(partesDMY[3]);
		const fecha = new Date(anio, mes - 1, dia);
		if (fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia) {
			return fecha;
		}
		return null;
	}

	const partesISO = limpia.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
	if (partesISO) {
		const anio = Number(partesISO[1]);
		const mes = Number(partesISO[2]);
		const dia = Number(partesISO[3]);
		const fecha = new Date(anio, mes - 1, dia);
		if (fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia) {
			return fecha;
		}
	}

	return null;
};

export const obtenerClaveMes = (fechaStr?: string | null): string => {
	const fecha = parsearFechaBitacora(fechaStr);
	if (!fecha) return '';
	const anio = fecha.getFullYear();
	const mes = String(fecha.getMonth() + 1).padStart(2, '0');
	return `${anio}-${mes}`;
};

export const obtenerPeriodoDeClaveMes = (claveMes: string) => {
	const match = claveMes.match(/^(\d{4})-(\d{2})$/);
	if (!match) {
		return {
			periodoTitulo: 'PERIODO SELECCIONADO',
			periodoDetalle: 'Registros seleccionados de bitácora',
			periodoCorto: 'el periodo seleccionado',
			anioFooter: String(new Date().getFullYear()),
		};
	}

	const anio = Number(match[1]);
	const mesIdx = Number(match[2]) - 1;
	const mesNombre = MESES_ES[mesIdx] || 'mes';
	const ultimoDia = new Date(anio, mesIdx + 1, 0).getDate();
	const mesCap = capitalizar(mesNombre);

	return {
		periodoTitulo: `${mesCap.toUpperCase()} ${anio}`,
		periodoDetalle: `${mesCap} ${anio} (del 1 al ${ultimoDia} de ${mesNombre} de ${anio})`,
		periodoCorto: `${mesNombre} de ${anio}`,
		anioFooter: String(anio),
	};
};

export const ordenarRegistrosPorFecha = (registros: RegistroReporte[]): RegistroReporte[] => {
	return [...registros].sort((a, b) => {
		const ta = parsearFechaBitacora(a.fecha)?.getTime() ?? Number.MAX_SAFE_INTEGER;
		const tb = parsearFechaBitacora(b.fecha)?.getTime() ?? Number.MAX_SAFE_INTEGER;
		if (ta !== tb) return ta - tb;
		return (a.marca_modelo || '').localeCompare(b.marca_modelo || '', 'es');
	});
};

export const normalizarEstatus = (estatus?: string | null): 'concluido' | 'en_proceso' | 'pendiente' => {
	const lower = (estatus || '').toLowerCase().trim();
	if (lower.includes('conclu')) return 'concluido';
	if (lower.includes('proceso')) return 'en_proceso';
	return 'pendiente';
};

export const formatearUbicacion = (area?: string | null, sucursal?: string | null): string => {
	const a = (area || '').trim();
	const s = (sucursal || '').trim();
	if (!a && !s) return 'Área y sucursal por confirmar';
	if (!a) return `Área por confirmar / ${s}`;
	if (!s) return `${a} / Sucursal por confirmar`;
	return `${a} / ${s}`;
};

export const contarEvidencias = (reg: RegistroReporte): number => {
	let total = 0;
	if ((reg.evidencia_url || '').trim()) total++;
	if ((reg.evidencia_url_2 || '').trim()) total++;
	return total;
};

/**
 * Agrupa los registros seleccionados para la tabla "2.- Resumen de Actividades Realizadas".
 */
export const agruparActividades = (registros: RegistroReporte[]): FilaActividad[] => {
	const grupos = new Map<string, RegistroReporte[]>();

	ordenarRegistrosPorFecha(registros).forEach((reg) => {
		const clave = (reg.tipo_equipo || '').trim() || 'Equipo / Otro';
		const lista = grupos.get(clave) || [];
		lista.push(reg);
		grupos.set(clave, lista);
	});

	return Array.from(grupos.entries()).map(([tipo, items]) => {
		const serviciosPorNombre = new Map<string, string[]>();
		items.forEach((item) => {
			const serv = (item.tipo_servicio || '').trim() || 'Servicio técnico';
			const modelo = (item.marca_modelo || '').trim() || 'equipo sin especificar';
			const lista = serviciosPorNombre.get(serv) || [];
			lista.push(modelo);
			serviciosPorNombre.set(serv, lista);
		});

		const partesDesc = Array.from(serviciosPorNombre.entries()).map(([serv, modelos]) => {
			const unicos = Array.from(new Set(modelos));
			return `${serv}: ${unirListaNatural(unicos)}`;
		});

		let concluidos = 0;
		let enProceso = 0;
		let pendientes = 0;
		items.forEach((item) => {
			const est = normalizarEstatus(item.estatus);
			if (est === 'concluido') concluidos++;
			else if (est === 'en_proceso') enProceso++;
			else pendientes++;
		});

		const partesEstatus: string[] = [];
		if (concluidos > 0) partesEstatus.push(`${concluidos} ${concluidos === 1 ? 'Concluido' : 'Concluidos'}`);
		if (enProceso > 0) partesEstatus.push(`${enProceso} En proceso`);
		if (pendientes > 0) partesEstatus.push(`${pendientes} ${pendientes === 1 ? 'Pendiente' : 'Pendientes'}`);

		return {
			tipo,
			cantidad: items.length,
			descripcion: `${partesDesc.join('; ')}.`,
			estatusResumen: partesEstatus.join('\n') || 'Pendiente',
		};
	});
};

export const generarResumenGeneral = (registros: RegistroReporte[], periodoCorto: string): string => {
	const total = registros.length;
	if (total === 0) return 'No hay registros seleccionados para este periodo.';

	const conteoServicios = new Map<string, number>();
	const ubicaciones = new Set<string>();
	let concluidos = 0;
	let enProceso = 0;
	let pendientes = 0;
	let sinUbicacion = 0;

	registros.forEach((reg) => {
		const serv = (reg.tipo_servicio || '').trim() || 'Servicio técnico';
		conteoServicios.set(serv, (conteoServicios.get(serv) || 0) + 1);

		const a = (reg.area || '').trim();
		const s = (reg.sucursal || '').trim();
		if (a && s) ubicaciones.add(`${a} / ${s}`);
		else sinUbicacion++;

		const est = normalizarEstatus(reg.estatus);
		if (est === 'concluido') concluidos++;
		else if (est === 'en_proceso') enProceso++;
		else pendientes++;
	});

	const detalleServicios = Array.from(conteoServicios.entries()).map(
		([serv, cant]) => `${cant} ${cant === 1 ? 'servicio' : 'servicios'} de ${serv.toLowerCase()}`
	);

	const parrafo1 = `Durante ${periodoCorto}, el área de Soporte Técnico registró ${total} ${total === 1 ? 'servicio' : 'servicios'}: ${unirListaNatural(detalleServicios)}.`;

	const partesUbicacion: string[] = [];
	if (ubicaciones.size > 0) {
		partesUbicacion.push(`Los servicios se atendieron en ${unirListaNatural(Array.from(ubicaciones))}.`);
	}
	if (sinUbicacion > 0) {
		partesUbicacion.push(
			`${sinUbicacion === 1 ? 'En uno de los registros' : `En ${sinUbicacion} registros`} falta confirmar el área o la sucursal.`
		);
	}

	const estadoPartes: string[] = [];
	if (concluidos > 0) estadoPartes.push(`${concluidos} ${concluidos === 1 ? 'concluido' : 'concluidos'}`);
	if (enProceso > 0) estadoPartes.push(`${enProceso} en proceso`);
	if (pendientes > 0) estadoPartes.push(`${pendientes} ${pendientes === 1 ? 'pendiente' : 'pendientes'}`);

	const parrafo2 = `${partesUbicacion.join(' ')} Al cierre del periodo, el desglose de estatus es: ${unirListaNatural(estadoPartes)}.`.trim();

	return `${parrafo1}\n\n${parrafo2}`;
};

export const generarDiagnosticoFallas = (registros: RegistroReporte[]): string => {
	if (registros.length === 0) return 'Sin registros seleccionados para evaluar.';

	const noPreventivos = registros.filter(
		(reg) => !(reg.tipo_servicio || '').toLowerCase().includes('preventivo')
	);

	if (noPreventivos.length === 0) {
		return 'Todos los servicios seleccionados corresponden a mantenimiento preventivo. No se reportaron fallas correctivas ni reemplazos de equipo durante el periodo.';
	}

	const detalles = noPreventivos.map((reg) => {
		const serv = (reg.tipo_servicio || 'intervención técnica').trim();
		const modelo = (reg.marca_modelo || 'equipo').trim();
		const desc = (reg.descripcion || '').trim();
		return desc ? `${serv} en ${modelo} — ${desc}` : `${serv} en ${modelo}`;
	});

	const encabezado =
		noPreventivos.length === 1
			? 'Se registró 1 intervención distinta al mantenimiento preventivo'
			: `Se registraron ${noPreventivos.length} intervenciones distintas al mantenimiento preventivo`;

	return `${encabezado}: ${unirListaNatural(detalles)}.`;
};

export const generarConclusion = (registros: RegistroReporte[], periodoCorto: string): string => {
	const total = registros.length;
	if (total === 0) return 'Sin registros seleccionados.';

	let concluidos = 0;
	let conDosFotos = 0;
	let conUnaFoto = 0;
	let sinFotos = 0;
	let sinDatosOpcionales = 0;

	registros.forEach((reg) => {
		if (normalizarEstatus(reg.estatus) === 'concluido') concluidos++;

		const fotos = contarEvidencias(reg);
		if (fotos >= 2) conDosFotos++;
		else if (fotos === 1) conUnaFoto++;
		else sinFotos++;

		if (!(reg.trabajador_asignado || '').trim() || !(reg.num_serie || '').trim()) {
			sinDatosOpcionales++;
		}
	});

	const tasa = Math.round((concluidos / total) * 100);
	const pendientesCierre = total - concluidos;

	const parrafo1 = `Durante ${periodoCorto}, el área de Soporte Técnico alcanzó una tasa de conclusión del ${tasa}% (${concluidos} de ${total} ${total === 1 ? 'servicio' : 'servicios'}). ${
		pendientesCierre > 0
			? `Quedaron ${pendientesCierre} ${pendientesCierre === 1 ? 'servicio pendiente o en proceso' : 'servicios pendientes o en proceso'}.`
			: 'Todos los servicios del periodo quedaron concluidos.'
	}`;

	const partesEvidencia: string[] = [];
	if (conDosFotos > 0) partesEvidencia.push(`${conDosFotos} con doble evidencia fotográfica`);
	if (conUnaFoto > 0) partesEvidencia.push(`${conUnaFoto} con una evidencia fotográfica`);
	if (sinFotos > 0) partesEvidencia.push(`${sinFotos} sin fotografía adjunta`);

	const notaCierre =
		sinDatosOpcionales > 0
			? ` Para el cierre administrativo, ${sinDatosOpcionales} ${sinDatosOpcionales === 1 ? 'registro tiene' : 'registros tienen'} trabajador asignado o número de serie pendiente por completar.`
			: ' Todos los registros cuentan con datos de identificación completos.';

	return `${parrafo1}\n\nEn cuanto a respaldo visual: ${unirListaNatural(partesEvidencia)}.${notaCierre}`;
};

export const construirTextosAutomaticos = (registros: RegistroReporte[], periodoCorto: string): TextosReporte => ({
	resumenGeneral: generarResumenGeneral(registros, periodoCorto),
	diagnosticoFallas: generarDiagnosticoFallas(registros),
	conclusion: generarConclusion(registros, periodoCorto),
});
