const API_URL = "http://localhost:3000/api";

let ultimoCodigoAnalizado = "";
let conversacionId = null;

// función para agregar mensajes al chat
function agregarMensaje(texto, tipo){

  const chat = document.getElementById("chatMessages");

  const msg = document.createElement("div");

  msg.classList.add("mensaje");

  if(tipo === "usuario"){
    msg.classList.add("usuario");
    msg.innerText = texto;
  }else{
    msg.classList.add("ia");
    msg.innerText = texto;
  }

  chat.appendChild(msg);

  chat.scrollTop = chat.scrollHeight;
}

function confirmarEliminar(id) {
  const confirmar = confirm("¿Estás seguro de eliminar esta conversación?");

  if (confirmar) {
    eliminarConversacion(id);
  }
}

function bloquearEntrada(){

  const codigo = document.getElementById("codigo");
  const lenguaje = document.getElementById("lenguaje");
  const modo = document.getElementById("modoAnalisis");
  const boton = document.getElementById("botonAnalizar");
  const carpetaBtn = document.querySelector("#seleccionarCarpeta");

  if(codigo) codigo.disabled = true;
  if(lenguaje) lenguaje.disabled = true;
  if(modo) modo.disabled = true;
  if(boton) boton.disabled = true;
  if(carpetaBtn) carpetaBtn.disabled = true;

}

function desbloquearEntrada(){

  const codigo = document.getElementById("codigo");
  const lenguaje = document.getElementById("lenguaje");
  const modo = document.getElementById("modoAnalisis");
  const boton = document.getElementById("botonAnalizar");
  const carpetaBtn = document.querySelector("#seleccionarCarpeta");

  if(codigo) codigo.disabled = false;
  if(lenguaje) lenguaje.disabled = false;
  if(modo) modo.disabled = false;
  if(boton) boton.disabled = false;
  if(carpetaBtn) carpetaBtn.disabled = false;

}

function formatearFecha(fechaISO) {

  const fecha = new Date(fechaISO);
  const ahora = new Date();

  const esMismoDia =
    fecha.getDate() === ahora.getDate() &&
    fecha.getMonth() === ahora.getMonth() &&
    fecha.getFullYear() === ahora.getFullYear();

  const ayer = new Date();
  ayer.setDate(ahora.getDate() - 1);

  const esAyer =
    fecha.getDate() === ayer.getDate() &&
    fecha.getMonth() === ayer.getMonth() &&
    fecha.getFullYear() === ayer.getFullYear();

  const hora = fecha.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });

  if (esMismoDia) return `Hoy ${hora}`;
  if (esAyer) return `Ayer ${hora}`;

  return fecha.toLocaleString();
}

function fechaValida(fecha) {
  if (typeof fecha === "string") return fecha;
  if (fecha.$date) return fecha.$date;
  return new Date(fecha);
}

async function analizar() {

  const lenguaje = document.getElementById("lenguaje").value;
  const codigo = document.getElementById("codigo").value;

  ultimoCodigoAnalizado = codigo;

  const resultadoDiv = document.getElementById("resultado");
  resultadoDiv.innerText = "Analizando...";

  const res = await fetch(`${API_URL}/analizar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lenguaje, codigo })
  });

  const data = await res.json();

  conversacionId = data.conversacionId;

  resultadoDiv.innerText = data.resultado || "Sin respuesta";
  
  //actualizar historial para menu de peticiones pasadas
  cargarHistorial();
}

async function analizarProyecto(){

  const input = document.getElementById("selectorCarpeta");
  const files = input.files;
  const lenguaje = document.getElementById("lenguaje").value;

  if(files.length === 0){
    alert("Seleccione una carpeta");
    desbloquearEntrada();
    return;
  }

  const resultadoDiv = document.getElementById("resultado");
  resultadoDiv.innerText = "Analizando proyecto...";

  // FormData para enviar archivos
  const formData = new FormData();

  for (let file of files) {
    formData.append("archivos", file);
  }

  formData.append("lenguaje", lenguaje);

  // fetch SIN headers JSON
  const res = await fetch(`${API_URL}/analizar-proyecto`,{
    method:"POST",
    body: formData
  });

  const data = await res.json();

  conversacionId = data.conversacionId;

  let texto = "";

  data.archivos.forEach(r => {
    texto += `Grupo: ${r.grupo.join(", ")}\n\n`;
    texto += `${r.resultado}\n`;
    texto += "-----------------------\n";
  });

  texto += "\n\nRESUMEN GLOBAL\n";
  texto += data.resumen;

  resultadoDiv.innerText = texto;

  // BOTON DESCARGA ZIP
  if(data.zip){

    const boton = document.createElement("a");

    boton.href = data.zip;
    boton.innerText = "Descargar proyecto refactorizado";
    boton.target = "_blank";

    boton.style.display = "block";
    boton.style.marginTop = "10px";

    resultadoDiv.appendChild(boton);

  }

  //actualizar historial para menu de peticiones pasadas
  cargarHistorial();

}

async function enviarChat() {

  const input = document.getElementById("chatInput");
  const mensaje = input.value;

  if (!mensaje) return;

  agregarMensaje(mensaje, "usuario");

  input.value = "";

  const res = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mensaje,
      conversacionId
    })
  });

  const data = await res.json();

  agregarMensaje(data.respuesta || "Sin respuesta", "ia");
}

// async function cargarHistorial() {

//   const res = await fetch(`${API_URL}/historial`);
//   const data = await res.json();

//   const div = document.getElementById("historial");
//   div.innerHTML = "";

//   data.forEach(conv => {

//     const item = document.createElement("div");

//     item.innerText = `${conv.lenguaje} - ${formatearFecha(fechaValida(conv.fecha))}`;

//     item.onclick = () => abrirConversacion(conv._id);

//     div.appendChild(item);

//   });
// }

async function cargarHistorial() {

  const res = await fetch(`${API_URL}/historial`, {
  cache: "no-store"
  });
  const data = await res.json();

  const div = document.getElementById("historial");
  div.innerHTML = "";

  data.forEach(conv => {

    const item = document.createElement("div");
    item.classList.add("item-historial");

    item.innerHTML = `
      <span class="texto-historial">
        ${conv.lenguaje} - ${formatearFecha(fechaValida(conv.fecha))}
      </span>
      <button class="btn-descargar">⬇️</button>
      <button class="btn-eliminar">🗑️</button>
    `;

    // abrir conversación (solo cuando clickeas el texto)
    // item.querySelector(".texto-historial").onclick = () => {
    //   abrirConversacion(conv._id);
    // };

    item.onclick = () => {
      abrirConversacion(conv._id);
    };

    // eliminar (evita que dispare el click del padre)
    item.querySelector(".btn-eliminar").onclick = async (e) => {
      e.stopPropagation();

      const confirmado = confirm("¿Eliminar conversación?");
      if (!confirmado) return;

      item.remove(); //desaparece al instante del UI

      await eliminarConversacion(conv._id);
    };

    // descargar
    item.querySelector(".btn-descargar").onclick = (e) => {
      e.stopPropagation();

      if (conv.zip) {
        window.open(conv.zip, "_blank");
      } else {
        alert("Este análisis no tiene archivo descargable");
      }
    };

    div.appendChild(item);

  });
}

async function abrirConversacion(id) {

  const res = await fetch(`${API_URL}/historial/${id}`);

  if(!res.ok){
    alert("La conversación ya no existe");
    await cargarHistorial();
    return;
  }

  const data = await res.json();

  if(!data){
    alert("Conversación no encontrada");
    await cargarHistorial();
    return;
  }

  conversacionId = data._id;

  document.getElementById("codigo").value = "";

  const chatDiv = document.getElementById("chatMessages");
  chatDiv.innerHTML = "";

  data.mensajes.forEach(m => {

  if (m.role === "system") return; // ignorar system

  // ignorar user automático inicial
  if (m.role === "user" && m.content.includes("Analiza el proyecto ubicado en")) return;

  if (m.role === "user") {
    agregarMensaje(m.content, "usuario");
  } else {
    agregarMensaje(m.content, "ia");
  }

});

  bloquearEntrada()
}

async function analizarEntrada(){

  bloquearEntrada();

  const modo = document.getElementById("modoAnalisis").value;

  if(modo === "codigo"){
    await analizar();
  }else{
    await analizarProyecto();
  }

}

// async function eliminarConversacion(id){
//   try {
//     const res = await fetch(`${API_URL}/eliminar/${id}`, {
//       method: "DELETE"
//     });

//     const data = await res.json();
//     console.log(data); 

//     if(conversacionId === id){
//       nuevaConversacion(); // resetea todo
//     }

//     await cargarHistorial();

//   } catch (error) {
//     console.error("Error al eliminar:", error);
//   }
// }

async function eliminarConversacion(id){
  try {
    await fetch(`${API_URL}/eliminar/${id}`, {
      method: "DELETE"
    });

    // 🔥 IMPORTANTE: limpiar UI antes de recargar
    document.getElementById("historial").innerHTML = "";

    if (conversacionId === id){
      nuevaConversacion();
    }

    await cargarHistorial();

  } catch (error) {
    console.error("Error al eliminar:", error);
  }
}

window.nuevaConversacion = async function () {

  conversacionId = null;
  ultimoCodigoAnalizado = "";

  document.getElementById("chatMessages").innerHTML = "";
  document.getElementById("resultado").innerHTML = "Aquí aparecerá el análisis de la IA";
  document.getElementById("codigo").value = "";

  const ruta = document.getElementById("selectorCarpeta");
  if (ruta) ruta.value = "";

  document.getElementById("infoCarpeta").innerText = ""; 

  desbloquearEntrada();

  await cargarHistorial();
};

// cambiar entre código y proyecto
document.addEventListener("DOMContentLoaded", () => {

  cargarHistorial(); 

  const modo = document.getElementById("modoAnalisis");
  const codigo = document.getElementById("codigo");
  const contenedorCarpeta = document.getElementById("contenedorCarpeta");

  const chatInput = document.getElementById("chatInput");

chatInput.addEventListener("keydown", function(e){
  
  //puse esto para evitar salto de línea
    if(e.key === "Enter" && !e.shiftKey){
      e.preventDefault();

    if(chatInput.value.trim() !== ""){
      enviarChat();
    }
}

});

  function actualizarModo(){
    if(modo.value === "codigo"){
      codigo.style.display = "block";
      contenedorCarpeta.style.display = "none";
    }else{
      codigo.style.display = "none";
      contenedorCarpeta.style.display = "block";
    }
  }

  modo.addEventListener("change", actualizarModo);

  actualizarModo();

  document.getElementById("selectorCarpeta").addEventListener("change", (e) => {

  const files = e.target.files;

  if(files.length === 0) return;

  // nombre de carpeta
  const nombreCarpeta = files[0].webkitRelativePath.split("/")[0];

  // contar archivos (ignorando basura)
  const archivosValidos = Array.from(files).filter(f =>
    !f.webkitRelativePath.includes("node_modules") &&
    !f.webkitRelativePath.includes(".git") &&
    !f.webkitRelativePath.includes("dist") &&
    !f.webkitRelativePath.includes("build")
  );

  // mostrar info
  document.getElementById("infoCarpeta").innerText =
    ` ${nombreCarpeta} | ${archivosValidos.length} archivos`;
});

});
