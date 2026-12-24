import sharp from 'sharp';
import {
	AlignmentType,
	BorderStyle,
	Document,
	Footer,
	ImageRun,
	Packer,
	Paragraph,
	ShadingType,
	Table,
	TableCell,
	TableLayoutType,
	TableRow,
	TextRun,
	VerticalAlignTable,
	WidthType,
} from 'docx';
import {
	agruparActividades,
	formatearUbicacion,
	normalizarEstatus,
	ordenarRegistrosPorFecha,
	type DatosReporteWord,
	type RegistroReporte,
} from './reporteWordResumen';

const FUENTE = 'Calibri';
const AZUL_MARINO = '0B2265';
const FONDO_ALT = 'F3F6FA';
const BORDE_HEX = 'C9D4E4';
const TEXTO_PRINCIPAL = '1E293B';
const TEXTO_SECUNDARIO = '475569';
const TEXTO_MUTED = '888888';

const COLOR_ESTATUS = {
	concluido: '1F6E43',
	en_proceso: '3730A3',
	pendiente: '8C5A16',
} as const;

const ANCHO_TOTAL_TWIPS = 10320; // US Letter (12240) - márgenes izq/der (960 * 2)
const BORDE_CELDA = {
	style: BorderStyle.SINGLE,
	size: 4,
	color: BORDE_HEX,
};
const BORDES_TABLA = {
	top: BORDE_CELDA,
	bottom: BORDE_CELDA,
	left: BORDE_CELDA,
	right: BORDE_CELDA,
};
const BORDES_HEADER = {
	top: { style: BorderStyle.SINGLE, size: 4, color: AZUL_MARINO },
	bottom: { style: BorderStyle.SINGLE, size: 4, color: AZUL_MARINO },
	left: { style: BorderStyle.SINGLE, size: 4, color: AZUL_MARINO },
	right: { style: BorderStyle.SINGLE, size: 4, color: AZUL_MARINO },
};

interface ImagenOptimizada {
	data: Buffer;
	width: number;
	height: number;
}

const MAX_IMG_ANCHO = 148;
const MAX_IMG_ALTO = 132;
const LOTE_DESCARGA = 4;

const descargarYOptimizarImagen = async (url?: string | null): Promise<ImagenOptimizada | 'vacia' | 'error'> => {
	const limpia = (url || '').trim();
	if (!limpia) return 'vacia';

	try {
		const res = await fetch(limpia, { signal: AbortSignal.timeout(10000) });
		if (!res.ok) return 'error';

		const arrayBuffer = await res.arrayBuffer();
		const entrada = Buffer.from(arrayBuffer);

		// Redimensiona y normaliza orientación EXIF en JPEG ligero para mantener el .docx rápido y pequeño
		const { data, info } = await sharp(entrada)
			.rotate()
			.resize({ width: 520, height: 460, fit: 'inside', withoutEnlargement: true })
			.flatten({ background: '#FFFFFF' })
			.jpeg({ quality: 80 })
			.toBuffer({ resolveWithObject: true });

		const origW = info.width || MAX_IMG_ANCHO;
		const origH = info.height || MAX_IMG_ALTO;
		const escala = Math.min(MAX_IMG_ANCHO / origW, MAX_IMG_ALTO / origH, 1);

		return {
			data,
			width: Math.max(1, Math.round(origW * escala)),
			height: Math.max(1, Math.round(origH * escala)),
		};
	} catch (err) {
		console.error('No se pudo optimizar evidencia para reporte Word:', limpia, err);
		return 'error';
	}
};

const descargarEvidenciasEnLotes = async (registros: RegistroReporte[]) => {
	const resultados: Array<[ImagenOptimizada | 'vacia' | 'error', ImagenOptimizada | 'vacia' | 'error']> = [];

	for (let i = 0; i < registros.length; i += LOTE_DESCARGA) {
		const lote = registros.slice(i, i + LOTE_DESCARGA);
		const procesado = await Promise.all(
			lote.map(async (reg): Promise<[ImagenOptimizada | 'vacia' | 'error', ImagenOptimizada | 'vacia' | 'error']> => {
				const [img1, img2] = await Promise.all([
					descargarYOptimizarImagen(reg.evidencia_url),
					descargarYOptimizarImagen(reg.evidencia_url_2),
				]);
				return [img1, img2];
			})
		);
		resultados.push(...procesado);
	}

	return resultados;
};

const crearHeadingSeccion = (texto: string, saltoPagina = false) =>
	new Paragraph({
		pageBreakBefore: saltoPagina,
		keepNext: true,
		spacing: { before: saltoPagina ? 0 : 280, after: 120 },
		children: [
			new TextRun({
				text: texto,
				font: FUENTE,
				size: 28,
				bold: true,
				color: AZUL_MARINO,
			}),
		],
	});

const crearParrafosTexto = (texto: string) => {
	const bloques = (texto || '')
		.split(/\n{2,}/)
		.map((b) => b.trim())
		.filter(Boolean);

	if (bloques.length === 0) return [];

	return bloques.map(
		(bloque) =>
			new Paragraph({
				spacing: { after: 130, line: 276 },
				alignment: AlignmentType.BOTH,
				children: [
					new TextRun({
						text: bloque.replace(/\n/g, ' '),
						font: FUENTE,
						size: 20,
						color: TEXTO_PRINCIPAL,
					}),
				],
			})
	);
};

const crearLineaMetadata = (etiqueta: string, valor: string) =>
	new Paragraph({
		spacing: { after: 55 },
		children: [
			new TextRun({ text: `${etiqueta}: `, font: FUENTE, size: 20, bold: true, color: TEXTO_PRINCIPAL }),
			new TextRun({ text: valor, font: FUENTE, size: 20, color: TEXTO_SECUNDARIO }),
		],
	});

const crearCeldaHeader = (texto: string, widthTwips: number) =>
	new TableCell({
		width: { size: widthTwips, type: WidthType.DXA },
		shading: { type: ShadingType.CLEAR, color: 'auto', fill: AZUL_MARINO },
		borders: BORDES_HEADER,
		verticalAlign: VerticalAlignTable.CENTER,
		margins: { top: 110, bottom: 110, left: 120, right: 120 },
		children: [
			new Paragraph({
				alignment: AlignmentType.CENTER,
				spacing: { after: 0 },
				children: [
					new TextRun({
						text: texto,
						font: FUENTE,
						size: 19,
						bold: true,
						color: 'FFFFFF',
					}),
				],
			}),
		],
	});

const crearCeldaImagen = (
	imagen: ImagenOptimizada | 'vacia' | 'error',
	widthTwips: number,
	fondo: string
) => {
	const contenido =
		typeof imagen === 'object'
			? new ImageRun({
					type: 'jpg',
					data: imagen.data,
					transformation: {
						width: imagen.width,
						height: imagen.height,
					},
			  })
			: new TextRun({
					text: imagen === 'vacia' ? 'Sin evidencia' : 'No disponible',
					font: FUENTE,
					size: 17,
					italics: true,
					color: TEXTO_MUTED,
			  });

	return new TableCell({
		width: { size: widthTwips, type: WidthType.DXA },
		shading: { type: ShadingType.CLEAR, color: 'auto', fill: fondo },
		borders: BORDES_TABLA,
		verticalAlign: VerticalAlignTable.CENTER,
		margins: { top: 90, bottom: 90, left: 80, right: 80 },
		children: [
			new Paragraph({
				alignment: AlignmentType.CENTER,
				spacing: { after: 0 },
				children: [contenido],
			}),
		],
	});
};

/**
 * Construye el archivo .docx completo y devuelve el Buffer listo para enviar como descarga.
 */
export const generarDocxBuffer = async (
	registrosEntrada: RegistroReporte[],
	datos: DatosReporteWord
): Promise<Buffer> => {
	const registros = ordenarRegistrosPorFecha(registrosEntrada);
	const actividades = agruparActividades(registros);
	const evidencias = await descargarEvidenciasEnLotes(registros);

	// Anchos de tabla 2 (Resumen de Actividades)
	const colAct = [2580, 1140, 4440, 2160];
	const tablaActividades = new Table({
		width: { size: ANCHO_TOTAL_TWIPS, type: WidthType.DXA },
		layout: TableLayoutType.FIXED,
		columnWidths: colAct,
		rows: [
			new TableRow({
				tableHeader: true,
				cantSplit: true,
				children: [
					crearCeldaHeader('Tipo de equipo / servicio', colAct[0]),
					crearCeldaHeader('Cantidad', colAct[1]),
					crearCeldaHeader('Descripción de trabajo', colAct[2]),
					crearCeldaHeader('Estatus', colAct[3]),
				],
			}),
			...actividades.map((fila, idx) => {
				const fondo = idx % 2 === 1 ? FONDO_ALT : 'FFFFFF';
				const lineasEstatus = fila.estatusResumen.split('\n');

				return new TableRow({
					cantSplit: true,
					children: [
						new TableCell({
							width: { size: colAct[0], type: WidthType.DXA },
							shading: { type: ShadingType.CLEAR, color: 'auto', fill: fondo },
							borders: BORDES_TABLA,
							verticalAlign: VerticalAlignTable.CENTER,
							margins: { top: 95, bottom: 95, left: 120, right: 120 },
							children: [
								new Paragraph({
									alignment: AlignmentType.CENTER,
									spacing: { after: 0 },
									children: [
										new TextRun({ text: fila.tipo, font: FUENTE, size: 19, bold: true, color: TEXTO_PRINCIPAL }),
									],
								}),
							],
						}),
						new TableCell({
							width: { size: colAct[1], type: WidthType.DXA },
							shading: { type: ShadingType.CLEAR, color: 'auto', fill: fondo },
							borders: BORDES_TABLA,
							verticalAlign: VerticalAlignTable.CENTER,
							margins: { top: 95, bottom: 95, left: 80, right: 80 },
							children: [
								new Paragraph({
									alignment: AlignmentType.CENTER,
									spacing: { after: 0 },
									children: [
										new TextRun({ text: String(fila.cantidad), font: FUENTE, size: 19, color: TEXTO_PRINCIPAL }),
									],
								}),
							],
						}),
						new TableCell({
							width: { size: colAct[2], type: WidthType.DXA },
							shading: { type: ShadingType.CLEAR, color: 'auto', fill: fondo },
							borders: BORDES_TABLA,
							verticalAlign: VerticalAlignTable.CENTER,
							margins: { top: 95, bottom: 95, left: 120, right: 120 },
							children: [
								new Paragraph({
									spacing: { after: 0, line: 250 },
									children: [
										new TextRun({ text: fila.descripcion, font: FUENTE, size: 19, color: TEXTO_PRINCIPAL }),
									],
								}),
							],
						}),
						new TableCell({
							width: { size: colAct[3], type: WidthType.DXA },
							shading: { type: ShadingType.CLEAR, color: 'auto', fill: fondo },
							borders: BORDES_TABLA,
							verticalAlign: VerticalAlignTable.CENTER,
							margins: { top: 95, bottom: 95, left: 90, right: 90 },
							children: lineasEstatus.map(
								(linea) =>
									new Paragraph({
										alignment: AlignmentType.CENTER,
										spacing: { after: 20 },
										children: [
											new TextRun({ text: linea, font: FUENTE, size: 18, color: TEXTO_PRINCIPAL }),
										],
									})
							),
						}),
					],
				});
			}),
		],
	});

	// Anchos de tabla 4 (Evidencia Fotográfica: 3 columnas solo si hay registros con doble foto)
	const haySegundaFoto = registros.some(
		(reg) => Boolean((reg.evidencia_url || '').trim() && (reg.evidencia_url_2 || '').trim())
	);
	const colEvid = haySegundaFoto ? [5160, 2580, 2580] : [6840, 3480];
	const tablaEvidencias = new Table({
		width: { size: ANCHO_TOTAL_TWIPS, type: WidthType.DXA },
		layout: TableLayoutType.FIXED,
		columnWidths: colEvid,
		rows: [
			new TableRow({
				tableHeader: true,
				cantSplit: true,
				children: haySegundaFoto
					? [
							crearCeldaHeader('Fecha, equipo y servicio', colEvid[0]),
							crearCeldaHeader('Evidencia 1', colEvid[1]),
							crearCeldaHeader('Evidencia 2', colEvid[2]),
					  ]
					: [
							crearCeldaHeader('Fecha, equipo y servicio', colEvid[0]),
							crearCeldaHeader('Evidencia', colEvid[1]),
					  ],
			}),
			...registros.map((reg, idx) => {
				const fondo = idx % 2 === 1 ? FONDO_ALT : 'FFFFFF';
				const [img1, img2] = evidencias[idx];
				const estClave = normalizarEstatus(reg.estatus);
				const colorEst = COLOR_ESTATUS[estClave];
				const equipoTexto = (reg.marca_modelo || '').trim() || (reg.tipo_equipo || '').trim() || 'Equipo';
				const serieTexto = (reg.num_serie || '').trim();
				const trabajadorTexto = (reg.trabajador_asignado || '').trim();
				const ubicacion = formatearUbicacion(reg.area, reg.sucursal);
				const servicioTexto = (reg.tipo_servicio || '').trim() || 'Servicio técnico';
				const estatusLabel = (reg.estatus || '').trim() || 'Pendiente';

				const parrafosInfo: Paragraph[] = [
					new Paragraph({
						spacing: { after: 45 },
						children: [
							new TextRun({
								text: `${reg.fecha}  |  ${equipoTexto}`,
								font: FUENTE,
								size: 20,
								bold: true,
								color: AZUL_MARINO,
							}),
						],
					}),
					new Paragraph({
						spacing: { after: 35 },
						children: [
							new TextRun({ text: ubicacion, font: FUENTE, size: 18, color: TEXTO_SECUNDARIO }),
						],
					}),
					new Paragraph({
						spacing: { after: serieTexto || trabajadorTexto ? 35 : 55 },
						children: [
							new TextRun({ text: servicioTexto, font: FUENTE, size: 18, color: TEXTO_PRINCIPAL }),
						],
					}),
				];

				if (serieTexto || trabajadorTexto) {
					const extra = [
						trabajadorTexto ? `Resp: ${trabajadorTexto}` : '',
						serieTexto ? `S/N: ${serieTexto}` : '',
					]
						.filter(Boolean)
						.join(' • ');
					parrafosInfo.push(
						new Paragraph({
							spacing: { after: 55 },
							children: [
								new TextRun({ text: extra, font: FUENTE, size: 16, color: TEXTO_MUTED }),
							],
						})
					);
				}

				parrafosInfo.push(
					new Paragraph({
						spacing: { after: 0 },
						children: [
							new TextRun({ text: estatusLabel, font: FUENTE, size: 18, bold: true, color: colorEst }),
						],
					})
				);

				const celdasImagen = haySegundaFoto
					? [
							crearCeldaImagen(img1, colEvid[1], fondo),
							crearCeldaImagen(img2, colEvid[2], fondo),
					  ]
					: [crearCeldaImagen(img1 !== 'vacia' ? img1 : img2, colEvid[1], fondo)];

				return new TableRow({
					cantSplit: true,
					children: [
						new TableCell({
							width: { size: colEvid[0], type: WidthType.DXA },
							shading: { type: ShadingType.CLEAR, color: 'auto', fill: fondo },
							borders: BORDES_TABLA,
							verticalAlign: VerticalAlignTable.CENTER,
							margins: { top: 100, bottom: 100, left: 140, right: 120 },
							children: parrafosInfo,
						}),
						...celdasImagen,
					],
				});
			}),
		],
	});

	const empresaFooter = (datos.empresa || 'Aceros Medina').trim();
	const anioFooter = (datos.anioFooter || String(new Date().getFullYear())).trim();

	const doc = new Document({
		creator: datos.autor || 'Soporte Técnico',
		title: `Reporte Mensual - ${empresaFooter} - ${datos.periodoTitulo}`,
		sections: [
			{
				properties: {
					page: {
						size: { width: 12240, height: 15840 },
						margin: { top: 900, bottom: 900, left: 960, right: 960, footer: 450 },
					},
				},
				footers: {
					default: new Footer({
						children: [
							new Paragraph({
								alignment: AlignmentType.CENTER,
								spacing: { after: 0 },
								children: [
									new TextRun({
										text: `${empresaFooter} – ${anioFooter}`,
										font: FUENTE,
										size: 18,
										color: TEXTO_MUTED,
									}),
								],
							}),
						],
					}),
				},
				children: [
					// Encabezado principal
					new Paragraph({
						alignment: AlignmentType.CENTER,
						spacing: { before: 120, after: 40 },
						children: [
							new TextRun({
								text: 'REPORTE MENSUAL – SOPORTE TÉCNICO',
								font: FUENTE,
								size: 36,
								bold: true,
								color: AZUL_MARINO,
							}),
						],
					}),
					new Paragraph({
						alignment: AlignmentType.CENTER,
						spacing: { after: 260 },
						children: [
							new TextRun({
								text: `${empresaFooter.toUpperCase()} – ${datos.periodoTitulo.toUpperCase()}`,
								font: FUENTE,
								size: 34,
								bold: true,
								color: AZUL_MARINO,
							}),
						],
					}),

					// Datos generales
					crearLineaMetadata('De', datos.autor),
					crearLineaMetadata('Área', datos.area),
					crearLineaMetadata('Periodo', datos.periodoDetalle),

					// 1.- Resumen General
					crearHeadingSeccion('1.- Resumen General'),
					...crearParrafosTexto(datos.resumenGeneral),

					// 2.- Resumen de Actividades Realizadas
					crearHeadingSeccion('2.- Resumen de Actividades Realizadas'),
					tablaActividades,
					new Paragraph({
						spacing: { before: 70, after: 80 },
						children: [
							new TextRun({
								text: 'Nota: Información generada a partir de los registros seleccionados en la bitácora digital.',
								font: FUENTE,
								size: 17,
								italics: true,
								color: TEXTO_SECUNDARIO,
							}),
						],
					}),

					// 3.- Diagnóstico sobre Fallas
					crearHeadingSeccion('3.- Diagnóstico sobre Fallas'),
					...crearParrafosTexto(datos.diagnosticoFallas),

					// 4.- Evidencia Fotográfica (inicia en nueva página como en el diseño)
					crearHeadingSeccion('4.- Evidencia Fotográfica de Servicios', true),
					new Paragraph({
						spacing: { after: 140 },
						children: [
							new TextRun({
								text: 'Evidencias originales de la bitácora, ordenadas por fecha de servicio.',
								font: FUENTE,
								size: 19,
								color: TEXTO_SECUNDARIO,
							}),
						],
					}),
					tablaEvidencias,

					// 5.- Conclusión
					crearHeadingSeccion('5.- Conclusión'),
					...crearParrafosTexto(datos.conclusion),
				],
			},
		],
	});

	return Packer.toBuffer(doc);
};
