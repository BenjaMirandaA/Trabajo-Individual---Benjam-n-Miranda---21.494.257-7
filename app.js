/* === APP.JS FINAL FUNCIONAL === */

// Espera que todo el DOM se cargue antes de ejecutar cualquier código
document.addEventListener("DOMContentLoaded", () => {
  console.log("✅ Dashboard iniciado...");

  // --- Inicializar navegación lateral ---
  // Selecciona todos los elementos de la barra lateral y las secciones
  const menuItems = document.querySelectorAll(".sidebar li");
  const sections = document.querySelectorAll(".section");

  // Recorre cada elemento del menú para agregar el comportamiento de clic
  menuItems.forEach(item => {
    item.addEventListener("click", () => {
      // Quita la clase 'active' de todos los items y la agrega al clickeado
      menuItems.forEach(i => i.classList.remove("active"));
      item.classList.add("active");

      // Muestra la sección correspondiente al item clickeado
      const sectionId = item.getAttribute("data-section");
      sections.forEach(sec => sec.classList.remove("active"));
      document.getElementById(sectionId).classList.add("active");
    });
  });

  // --- Validar librerías ---
  // Verifica si PapaParse está cargado
  if (typeof Papa === "undefined") {
    console.error("❌ PapaParse no se cargó.");
    alert("Error crítico: no se pudo cargar PapaParse.");
    return;
  }
  // Verifica si Chart.js está cargado
  if (typeof Chart === "undefined") {
    console.error("❌ Chart.js no se cargó.");
    alert("Error crítico: no se pudo cargar Chart.js.");
    return;
  }

  // --- Cargar CSV ---
  // Utiliza PapaParse para leer un archivo CSV externo
  Papa.parse("datos_limpios.csv", {
    download: true,          // descarga el archivo desde la URL proporcionada
    header: true,            // usa la primera fila como nombres de columnas
    dynamicTyping: true,     // convierte los valores automáticamente a su tipo
    skipEmptyLines: true,    // ignora filas vacías
    complete: function (results) {
      // Maneja errores en la lectura del CSV
      if (results.errors.length) {
        console.error("Errores en el CSV:", results.errors);
        alert("Error al leer el CSV. Revisa la consola.");
        return;
      }

      // Filtra datos válidos que tengan ID y Fecha
      const data = results.data.filter(row => row.ID_Transaccion && row.Fecha);
      if (!data.length) {
        alert("El CSV no tiene datos válidos.");
        return;
      }

      console.log(`📊 ${data.length} registros cargados correctamente.`);

      // Llama a las funciones que procesan los KPIs y crean los gráficos
      procesarKPIs(data);
      crearGraficoVentasMensuales(data);
      crearGraficoTopProductos(data);
      crearGraficoMetodosPago(data);
      crearGraficoVentasPais(data);
    },
    error: function (err) {
      // Maneja error si el archivo no se carga
      console.error("Error al cargar CSV:", err);
      alert("No se pudo cargar el archivo 'datos_limpios.csv'.");
    }
  });
});

// === FUNCIONES DE ANÁLISIS ===

// Función para formatear números a moneda chilena
const formatCurrency = val => val.toLocaleString("es-CL", { style: "currency", currency: "CLP", minimumFractionDigits: 0 });

// Calcula y muestra los KPIs principales
function procesarKPIs(data) {
  const totalRevenue = data.reduce((sum, row) => sum + row.Total_Venta, 0); // Suma de ingresos totales
  const totalUnits = data.reduce((sum, row) => sum + row.Cantidad, 0);       // Suma de unidades vendidas
  const totalTransactions = data.length;                                      // Total de transacciones
  const avgOrderValue = totalRevenue / totalTransactions;                     // Valor promedio por transacción

  // Actualiza los elementos HTML con los KPIs calculados
  document.getElementById("kpi-total-revenue").textContent = formatCurrency(totalRevenue);
  document.getElementById("kpi-total-units").textContent = totalUnits;
  document.getElementById("kpi-total-transactions").textContent = totalTransactions;
  document.getElementById("kpi-avg-order-value").textContent = formatCurrency(avgOrderValue);
}

// Crea un gráfico de línea con las ventas mensuales
function crearGraficoVentasMensuales(data) {
  const ventasPorMes = Array(12).fill(0); // Inicializa un array de 12 meses en 0
  data.forEach(row => {
    const [year, month] = row.Fecha.split("-");
    const idx = parseInt(month) - 1;
    if (!isNaN(idx)) ventasPorMes[idx] += row.Total_Venta; // Suma ventas por mes
  });

  const ctx = document.getElementById("monthlySalesChart").getContext("2d");
  new Chart(ctx, {
    type: "line",
    data: {
      labels: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
      datasets: [{
        label: "Ingresos Mensuales",
        data: ventasPorMes,
        borderColor: "#0ee90eff",
        backgroundColor: "rgba(14, 233, 14, 0.1)",
        fill: true,
        tension: 0.3
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

// Crea un gráfico de barras con los 5 productos más vendidos
function crearGraficoTopProductos(data) {
  const ventasPorProducto = {};
  data.forEach(row => ventasPorProducto[row.Nombre_Producto] = (ventasPorProducto[row.Nombre_Producto] || 0) + row.Total_Venta);

  const top5 = Object.entries(ventasPorProducto).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const colores = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

  const ctx = document.getElementById("topProductsChart").getContext("2d");
  new Chart(ctx, {
    type: "bar",
    data: {
      labels: top5.map(e => e[0]),
      datasets: [{
        label: "Ingresos por Producto",
        data: top5.map(e => e[1]),
        backgroundColor: colores,
        borderRadius: 6
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

// Crea un gráfico de tipo doughnut con los métodos de pago
function crearGraficoMetodosPago(data) {
  const metodos = {};
  data.forEach(row => metodos[row.Metodo_Pago] = (metodos[row.Metodo_Pago] || 0) + 1);

  const colores = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6"];

  const ctx = document.getElementById("paymentMethodsChart").getContext("2d");
  new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: Object.keys(metodos),
      datasets: [{
        data: Object.values(metodos),
        backgroundColor: colores.slice(0, Object.keys(metodos).length)
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

// Crea un gráfico de barras horizontal con ventas por país
function crearGraficoVentasPais(data) { 
  const ventasPorPais = {}; 
  data.forEach(row => ventasPorPais[row.Pais] = (ventasPorPais[row.Pais] || 0) + row.Total_Venta); 
  const colores = [ "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6", "#3b82f6", "#ec4899", "#84cc16", "#06b6d4" ]; 
  const ctx = document.getElementById("salesByCountryChart").getContext("2d"); 
  new Chart(ctx, { 
    type: "bar", 
    data: { 
      labels: Object.keys(ventasPorPais), 
      datasets: [{ 
        label: "Ingresos por País", 
        data: Object.values(ventasPorPais), 
        backgroundColor: colores.slice(0, Object.keys(ventasPorPais).length), 
        borderRadius: 6 
      }] 
    }, 
    options: { 
      indexAxis: "y", // Gráfico horizontal
      responsive: true, 
      maintainAspectRatio: false 
    } 
  }); 
}
