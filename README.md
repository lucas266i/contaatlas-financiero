# ContaAtlas Financiero
Aplicación estática, local-first, sin API ni registro. Para compilar con el lector PDF local: npm install --omit=optional y npm run build; servir dist/ con un servidor estático. Vercel ejecuta la compilación. Sin el lector instalado, el resto de módulos puede abrirse desde index.html.
- Múltiples expedientes empresa/periodo, almacenamiento local y copia JSON.
- Modelo XLSX con fórmulas y plantilla sin datos, importador específico para el modelo original de balance y resultados y para la plantilla propia.
- Ingresos y gastos positivos, contra-activos negativos. Las celdas no informadas se usan como cero solo para cálculos provisionales y se detectan en validaciones.
- 14 modelos Word editables, PDF por impresión del navegador (seleccionar Guardar como PDF), conversión simplificada de DOCX/XLSX a vista imprimible.
- Firma manuscrita/imagen local, opt-in al exportar informe. No firma digital criptográfica, validación de identidad ni auditoría.
- El flujo y patrimonio requieren movimientos reales, no se deducen automáticamente del balance. Estado de cambios en situación financiera complementario.
- No se incluyen datos de ejemplos originales ni archivos privados. El importador lee valores guardados y advierte sobre fórmulas del modelo original; revisar saldos. Se corrigieron referencias, subtotales y tasas estimadas en el modelo nuevo.
- Ley 222 de 1995 arts. 36-38, 47: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=6739. Los documentos son borradores; revisar marco y requisitos específicos.
- No admite .doc/.xls ni conserva fielmente todas las imágenes/formatos al convertir. En esos casos usar la exportación nativa de Office/LibreOffice.

## Proyección anual (v1.1)
- Módulo independiente de los saldos históricos. Dos métodos: ingresos/activos/capital y porcentajes (o monto objetivo de activo corriente); o márgenes, endeudamiento y razón corriente objetivo.
- Los porcentajes de cada grupo son editables y deben sumar 100%. Distribución acumulada redondeada a miles de COP (configurable a pesos), conservando los subtotales. La provisión de renta del 35% es un supuesto, no una liquidación tributaria.
- En modo indicadores se deriva el activo total del patrimonio y endeudamiento objetivo, y el activo corriente del pasivo corriente y razón corriente. Si no son compatibles, se bloquea la exportación.
- Proyecciones XLSX con supuestos, fórmulas, validaciones y comparación con histórico informado; DOCX/PDF sin firmas ni certificaciones. No se altera el saldo histórico y no se usan proyecciones en las certificaciones.

## Importación histórica asistida (v1.2)
- Pega texto o extrae tablas de Word DOCX y texto de PDF mediante PDF.js (Apache 2.0), procesados localmente. El PDF escaneado no tiene OCR.
- Selecciona periodo histórico, columna y unidades; revisa y confirma cuentas e importes. No deduce detalle a partir de totales: registra los subtotales visibles como referencias separadas.
- No altera los demás periodos ni los escenarios proyectados. No carga documentos privados al repositorio.
