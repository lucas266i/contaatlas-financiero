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

## Estados comparativos en formato contable (v1.3)
- Dentro de Proyección financiera, carga el histórico por año y por estado, de manera independiente: resultados integrales y situación financiera. Pega texto o carga PDF con texto/DOCX; revisa las cuentas y guarda solo para el escenario comparativo. Se conserva cada año y no se sobrescriben los saldos contables reales. Los documentos escaneados requieren OCR externo.
- El XLSX abre en las hojas ESTADO DE RESULTADOS y BALANCE GENERAL, con la distribución del modelo original (ERI por secciones, balance de activos frente a pasivo y patrimonio). Incluye ambos años, AV de ambos periodos y variaciones; celdas históricas sin dato quedan en blanco. Subtotales, fórmulas del escenario y capital de trabajo se recalculan.
- Word y PDF usan el mismo orden, los mismos datos, subtotales y comparaciones, con títulos centrados, valores alineados a la derecha, tablas de ancho fijo y formato oficio vertical para ERI / horizontal para el balance. PDF se obtiene mediante Guardar como PDF del navegador; la disposición puede variar según el controlador de impresión.
- Capital de trabajo = activo corriente − pasivo corriente; se muestra también para el histórico cuando ambas cuentas están disponibles.
- Se usan únicamente etiquetas y estructura genéricas del modelo: no se publica ningún dato, firma, documento o identidad del archivo contable original.

## Acceso privado y bóveda (v1.4)
- Mantener Vercel Authentication en **All Deployments**, sin enlaces de bypass ni invitados. No se reemplaza por un login JavaScript: el control de acceso al sitio es de Vercel.
- Tras la autenticación Vercel, cada navegador configura su propio usuario y contraseña (mínimo 12 caracteres). El expediente queda cifrado en IndexedDB mediante AES-256-GCM con IV aleatorio por escritura, clave derivada con PBKDF2-SHA256, 600.000 iteraciones y sal aleatoria. No se guarda ni se envía la contraseña. Se migra el almacenamiento local anterior solo después de una escritura cifrada exitosa. Una única pestaña a la vez mediante Web Locks.
- Bloqueo manual y automático tras 15 minutos de inactividad; cinco intentos fallidos bloquean cinco minutos a nivel de navegador. No es limitación global ni protege ante manipulación del dispositivo; el cifrado permanece. Requiere navegador moderno con HTTPS, IndexedDB y Web Locks. Evita borrar los datos del navegador; no existe recuperación de contraseña.
- Copias JSON cifradas portables; se pueden restaurar copias antiguas en claro, que se guardan cifradas. Documentos XLSX/DOCX/PDF exportados por el usuario no están cifrados. Una sesión abierta o malware puede leer los datos visibles.


## Conciliación del activo fijo (v1.4.1)
- El activo objetivo y el capital no se incrementan automáticamente. Si el patrimonio inicial más la utilidad proyectada supera ese objetivo, se muestran el desglose exacto, el exceso, la utilidad máxima compatible y el activo mínimo, junto a los datos iniciales.
- En modo porcentajes, si existen supuestos compatibles, se ofrece una simulación explícita del costo mínimo (en pasos de 0,01 puntos porcentuales) que conserva activo, ingresos y patrimonio inicial. No se aplica sin confirmación; no constituye evidencia de costos reales. Si el patrimonio inicial supera el activo, no se sugiere reducir capital ni forzar una pérdida.
- Se bloquea la exportación conjunta solo cuando hay supuestos incompatibles. Las distribuciones, ecuación contable y redondeo se verifican antes de exportar.

## Administrador único en servidor (v1.5)
- Cuenta fija e inmutable `lucas266i`, sin registros, invitaciones, roles adicionales ni cuentas secundarias. Autenticación externa de Vercel **All Deployments** se mantiene en producción y previews; no crear bypasses.
- El middleware se ejecuta en cada ruta, incluidos archivos estáticos. Valida contraseña mediante PBKDF2-SHA256 (600.000 iteraciones y sal aleatoria) y TOTP (SHA-1, 30 segundos, 6 dígitos). Cookie de sesión HMAC-SHA256, HttpOnly, Secure, SameSite Strict y duración inactiva 15 minutos / absoluta 8 horas. Cierre de sesión invalida la cookie del navegador; los tokens robados no tienen revocación centralizada. Requiere HTTPS. Los POST sensibles validan Origin; errores no incluyen datos secretos.
- El límite complementario del proceso es 5 intentos por IP/5 min. WAF del proyecto también aplica 5 solicitudes por IP/5 min a `/acceso/verificar` (ventana fija regional; no un contador único global). El bloqueo de reutilización de TOTP es por instancia de proceso. No hay base de datos de sesiones, sincronización de expedientes, registro remoto de eventos ni recuperación automática; se preserva la bóveda local v1.4.
- **Activación**: desplegar un preview protegido sin la variable. Abrir `/acceso/configurar`; elegir contraseña de al menos 16 caracteres y enrolar la clave TOTP en una app autenticadora, verificar el código. El asistente calcula el verificador, sal, secreto TOTP y clave de firma en el navegador. Copiar únicamente a una variable Secret `CONTAATLAS_ADMIN_CONFIG` de Vercel (Production y Preview). No compartir por chat, no incluir en código ni exportar la variable. Volver a desplegar tras guardar la variable. Comprobar autenticación antes de promover la versión a producción. Si falta el secreto válido, el servidor bloquea la aplicación; solo en preview queda disponible el asistente.
- Pruebas automatizadas: `npm test`, con criptografía real y adaptadores locales de prueba; las pruebas con datos simulados nunca crean usuarios reales. Mantener la producción anterior hasta terminar la configuración y verificar el nuevo inicio de sesión.
