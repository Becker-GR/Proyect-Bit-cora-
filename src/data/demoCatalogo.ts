export const SUCURSALES_DEMO = [
	'Sucursal Gemini 201',
	'Nodo Nexus 404',
	'Base Quantum 07',
	'Centro Vector 12',
	'Estación Byte 88',
	'Terminal Pulse 305',
	'Subestación Vertex 99',
	'Punto Cero 101',
] as const;

export const AREAS_DEMO = [
	'Técnico de Soporte en Sitio',
	'Ingeniero de Campo',
	'Automatización y Scripts',
	'Full-Stack / Frontend',
	'Administrador de Sistemas',
	'Analista de Telemetría',
	'Infraestructura y Cloud',
] as const;

export const TIPOS_SERVICIO_DEMO = [
	'Mantenimiento Preventivo',
	'Calibración de Red',
	'Actualización de Firmware',
	'Reemplazo Modular',
	'Diagnóstico de Telemetría',
] as const;

export interface RegistroDemo {
	id: string;
	fecha: string;
	sucursal: string;
	area: string;
	persona: string;
	tipoEquipo: string;
	marcaModelo: string;
	serie: string;
	tipoServicio: string;
	estatus: 'Concluido' | 'En Proceso' | 'Pendiente';
	descripcion: string;
	evidenciaUrl: string;
	perfilTecnico: string;
}

export const REGISTROS_DEMO_INICIALES: RegistroDemo[] = [
	{
		id: 'demo-1',
		fecha: '12/12/2026',
		sucursal: 'Sucursal Gemini 201',
		area: 'Infraestructura y Cloud',
		persona: 'Lucía Mendoza',
		tipoEquipo: 'PC',
		marcaModelo: 'Gemini PC Ultra',
		serie: 'GMN-PC-8801',
		tipoServicio: 'Mantenimiento Preventivo',
		estatus: 'Concluido',
		descripcion: 'Limpieza interna, cambio de pasta térmica y prueba de flujo de aire.',
		evidenciaUrl: '/demo/PCdeGemini.jpeg',
		perfilTecnico: 'Invitado',
	},
	{
		id: 'demo-2',
		fecha: '10/12/2026',
		sucursal: 'Nodo Nexus 404',
		area: 'Automatización y Scripts',
		persona: 'Carlos Méndez',
		tipoEquipo: 'Laptop',
		marcaModelo: 'Gemini Notebook Pro',
		serie: 'GMN-NB-4042',
		tipoServicio: 'Actualización de Firmware',
		estatus: 'En Proceso',
		descripcion: 'Actualización de BIOS y calibración de batería en estación móvil.',
		evidenciaUrl: '/demo/LaptopChromeOs.jpeg',
		perfilTecnico: 'Invitado',
	},
	{
		id: 'demo-3',
		fecha: '05/12/2026',
		sucursal: 'Base Quantum 07',
		area: 'Técnico de Soporte en Sitio',
		persona: 'Sofía Navarro',
		tipoEquipo: 'Impresora',
		marcaModelo: 'Gemini Printer Pro',
		serie: 'GMN-PR-1093',
		tipoServicio: 'Reemplazo Modular',
		estatus: 'Pendiente',
		descripcion: 'Pendiente cambio de rodillo de alimentación y limpieza de tóner.',
		evidenciaUrl: '/demo/ImpresoraGemini.jpeg',
		perfilTecnico: 'Invitado',
	},
	{
		id: 'demo-4',
		fecha: '18/11/2026',
		sucursal: 'Centro Vector 12',
		area: 'Administrador de Sistemas',
		persona: 'Diego Salazar',
		tipoEquipo: 'Servidor',
		marcaModelo: 'Gemini Enterprise X1',
		serie: 'GMN-SRV-0012',
		tipoServicio: 'Diagnóstico de Telemetría',
		estatus: 'Concluido',
		descripcion: 'Revisión de arreglo RAID y verificación de temperaturas en rack.',
		evidenciaUrl: '/demo/ServidorGemini.jpeg',
		perfilTecnico: 'Invitado',
	},
	{
		id: 'demo-5',
		fecha: '09/11/2026',
		sucursal: 'Estación Byte 88',
		area: 'Analista de Telemetría',
		persona: 'Elena Ríos',
		tipoEquipo: 'Otro',
		marcaModelo: 'Router InterGemini',
		serie: 'GMN-RTR-8850',
		tipoServicio: 'Calibración de Red',
		estatus: 'Concluido',
		descripcion: 'Ajuste de canales Wi-Fi y respaldo de configuración de red.',
		evidenciaUrl: '/demo/RouterGemini.jpeg',
		perfilTecnico: 'Invitado',
	},
	{
		id: 'demo-6',
		fecha: '22/10/2026',
		sucursal: 'Terminal Pulse 305',
		area: 'Full-Stack / Frontend',
		persona: 'Mateo Herrera',
		tipoEquipo: 'Otro',
		marcaModelo: 'Monitor Gemini HDR',
		serie: 'GMN-MON-3057',
		tipoServicio: 'Calibración de Red',
		estatus: 'En Proceso',
		descripcion: 'Prueba de puerto DisplayPort y calibración de color.',
		evidenciaUrl: '/demo/MonitorGemini1.jpeg',
		perfilTecnico: 'Invitado',
	},
	{
		id: 'demo-7',
		fecha: '14/09/2026',
		sucursal: 'Punto Cero 101',
		area: 'Ingeniero de Campo',
		persona: 'Valeria Cruz',
		tipoEquipo: 'PC',
		marcaModelo: 'Antigravity Harman',
		serie: 'GMN-AG-0101',
		tipoServicio: 'Mantenimiento Preventivo',
		estatus: 'Pendiente',
		descripcion: 'Inspección programada de estación principal y periféricos.',
		evidenciaUrl: '/demo/PCMonitorGemini.jpeg',
		perfilTecnico: 'Invitado',
	},
];