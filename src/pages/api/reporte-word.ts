import type { APIRoute } from 'astro';
import { obtenerPermisos, obtenerSesionConPerfil, supabase } from '../../lib/supabase';
import {
	construirTextosAutomaticos,
	ordenarRegistrosPorFecha,
	type DatosReporteWord,
	type RegistroReporte,
} from '../../lib/reporteWordResumen';
import { generarDocxBuffer } from '../../lib/generadorDocx';

const respuestaJson = (body: Record<string, unknown>, status: number) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});

const limpiarNombreArchivo = (texto: string) =>
	texto
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-zA-Z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 60) || 'Reporte-Mensual';

export const POST: APIRoute = async ({ request, cookies }) => {
	try {
		const sesion = await obtenerSesionConPerfil(cookies);
		if (!sesion) {
			return respuestaJson({ error: 'No autenticado. Inicia sesión primero.' }, 401);
		}

		const permisos = obtenerPermisos(sesion.perfil);
		if (!permisos.esAdmin) {
			return respuestaJson({ error: 'Solo los administradores pueden exportar reportes a Word.' }, 403);
		}

		const body = (await request.json().catch(() => null)) as Partial<DatosReporteWord> | null;
		const idsLimpios = Array.isArray(body?.ids)
			? Array.from(new Set(body.ids.map((id) => String(id).trim()).filter(Boolean)))
			: [];

		if (idsLimpios.length === 0) {
			return respuestaJson({ error: 'Selecciona al menos un registro para generar el reporte.' }, 400);
		}

		// Consulta los registros reales en Supabase (incluidas las dos URLs de evidencia)
		const { data, error } = await supabase
			.from('bitacora')
			.select(
				'id, fecha, sucursal, area, trabajador_asignado, tipo_equipo, marca_modelo, num_serie, tipo_servicio, estatus, descripcion, perfil_tecnico, evidencia_url, evidencia_url_2'
			)
			.in('id', idsLimpios);

		if (error) {
			console.error('Error consultando registros para reporte Word:', error.message);
			return respuestaJson({ error: 'No se pudieron consultar los registros seleccionados.' }, 500);
		}

		const registros = ordenarRegistrosPorFecha((data || []) as RegistroReporte[]);
		if (registros.length === 0) {
			return respuestaJson({ error: 'No se encontraron registros válidos con los IDs enviados.' }, 404);
		}

		const empresa = (body?.empresa || 'Aceros Medina').toString().trim() || 'Aceros Medina';
		const autor = (body?.autor || sesion.perfil.nombre || 'Soporte Técnico').toString().trim();
		const area = (body?.area || 'Soporte Técnico / Sistemas (TI)').toString().trim();
		const periodoTitulo = (body?.periodoTitulo || 'PERIODO SELECCIONADO').toString().trim();
		const periodoDetalle = (body?.periodoDetalle || periodoTitulo).toString().trim();
		const anioFooter = (body?.anioFooter || String(new Date().getFullYear())).toString().trim();

		const auto = construirTextosAutomaticos(registros, periodoTitulo.toLowerCase());

		const datosFinales: DatosReporteWord = {
			ids: idsLimpios,
			empresa,
			autor,
			area,
			periodoTitulo,
			periodoDetalle,
			anioFooter,
			resumenGeneral: (body?.resumenGeneral || '').toString().trim() || auto.resumenGeneral,
			diagnosticoFallas: (body?.diagnosticoFallas || '').toString().trim() || auto.diagnosticoFallas,
			conclusion: (body?.conclusion || '').toString().trim() || auto.conclusion,
		};

		const buffer = await generarDocxBuffer(registros, datosFinales);
		const slugPeriodo = limpiarNombreArchivo(periodoTitulo);
		const nombreArchivo = `Reporte-Mensual-${slugPeriodo}.docx`;

		return new Response(new Uint8Array(buffer), {
			status: 200,
			headers: {
				'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
				'Content-Disposition': `attachment; filename="${nombreArchivo}"`,
				'Cache-Control': 'no-store',
			},
		});
	} catch (err: any) {
		console.error('Error generando reporte Word:', err);
		return respuestaJson({ error: err?.message || 'Error interno al generar el archivo Word.' }, 500);
	}
};
