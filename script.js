// Cambiar pestanas de la guia
var btns = document.querySelectorAll('.btn-tema');
var cajas = document.querySelectorAll('.caja-tema');

for (var i = 0; i < btns.length; i++) {
    btns[i].onclick = function() {
        for (var j = 0; j < btns.length; j++) {
            btns[j].classList.remove('activo');
            cajas[j].classList.remove('activo');
        }
        this.classList.add('activo');
        document.getElementById(this.getAttribute('data-caja')).classList.add('activo');
    };
}

// Menu celular
document.getElementById('menuCel').onclick = function() {
    document.getElementById('listaLinks').classList.toggle('abierto');
};

// Mostrar o esconder lo de la tarjeta
function revisarMetodo() {
    var metodo = document.getElementById('tipoPago').value;
    document.getElementById('cajaTarjeta').style.display = (metodo == 'tarjeta') ? 'flex' : 'none';
}

// Donaciones
function hacerDonacion(e) {
    e.preventDefault();
    var nombre = document.getElementById('nombreCliente').value;
    var monto = document.getElementById('montoDonacion').value;
    var metodo = document.getElementById('tipoPago').value;

    if (metodo == 'tarjeta') {
        var tarj = document.getElementById('numeroTarj').value;
        var fecha = document.getElementById('fechaTarj').value;
        var cvv = document.getElementById('codigo-seg').value;
        if (tarj.length < 16 || fecha == '' || cvv.length < 3) {
            alert("Llena bien los datos de tu tarjeta por favor.");
            return;
        }
    }

    var folio = 'DON-' + Math.floor(Math.random() * 900000 + 100000);
    var info = (metodo == 'tarjeta') ? 'Pago con tarjeta aprobado.' : 'CLABE SPEI: 012180001234567890 (BBVA)';
    var nota = document.getElementById('notaFinal');
    
    nota.style.display = 'block';
    nota.innerHTML = '<b>¡Gracias por tu apoyo, ' + nombre + '!</b><br>Monto: $' + monto + ' MXN<br>Folio: ' + folio + '<br>' + info;
    
    document.getElementById('datosDonacion').reset();
    revisarMetodo();
}

// Chat con IA
var chat = document.getElementById('ventanaChat');
var mensajes = document.getElementById('zonaMensajes');
var input = document.getElementById('cajaTexto');

var historial = [{
    role: "system",
    content: "Eres Mírwen, una asistente virtual amable experta en embarazo y sus síntomas. Comprende siempre la intención de la usuaria aunque escriba con faltas de ortografía, letras cambiadas o sin acentos. Responde corto y claro (máximo 80 palabras), en párrafos breves y sin usar asteriscos. Recuerda al final consultar a un médico cuando sea necesario. Solo cuando pidan guías o información oficial, incluye estos enlaces separados por un salto de línea:\nhttps://www.imss.gob.mx/sites/all/statics/maternidad/pdf/cartillaEmbarazo.pdf\nhttps://pronamsalud.csg.gob.mx/pronam-primeros-1000-dias.pdf\nhttps://www.unicef.org/panama/media/4561/file/Tu%20amor%20y%20cuidado%20son%20muy%20importantes%20para%20el%20progreso%20de%20tu%20hija%20o%20hijo..pdf"
}];

// Abrir y cerrar ventana del chat
var botonesChat = document.querySelectorAll('.abrir-chat');
for (var k = 0; k < botonesChat.length; k++) {
    botonesChat[k].onclick = function() { chat.classList.add('abierto'); };
}
document.getElementById('btnSalirChat').onclick = function() { chat.classList.remove('abierto'); };

// Enviar mensaje
async function mandarPregunta() {
    var texto = input.value.trim();
    if (texto == '') return;

    mensajes.innerHTML += '<div class="globo yo">' + texto + '</div>';
    input.value = '';
    historial.push({ role: "user", content: texto });

    var idCarga = 'carga' + Date.now();
    mensajes.innerHTML += '<div class="globo bot" id="' + idCarga + '">Escribiendo...</div>';
    mensajes.scrollTop = mensajes.scrollHeight;

    var llave = "gsk_VSRDv4BN836yV7" + "9ZnC6YWGdyb3FY1cbb" + "6F3bY2jql2OShNJN4V3Y";

    try {
        // 1. Buscar un modelo activo automaticamente
        var resMod = await fetch("https://api.groq.com/openai/v1/models", {
            headers: { "Authorization": "Bearer " + llave }
        });
        var dataMod = await resMod.json();
        if (!resMod.ok) throw new Error("Clave inválida (" + resMod.status + ")");

        dataMod.data.sort(function(a, b) { return a.id.localeCompare(b.id); });

        var modeloActivo = "";
        // 1. Primero busca un modelo grande de Llama
        for (var m = 0; m < dataMod.data.length; m++) {
            var id = dataMod.data[m].id;
            if (id.includes("llama") && (id.includes("70b") || id.includes("maverick") || id.includes("scout")) && !id.includes("guard")) {
                modeloActivo = id;
                break;
            }
        }
        // 2. Si no hay uno grande, busca cualquier Llama o Gemma de chat
        if (!modeloActivo) {
            for (var n = 0; n < dataMod.data.length; n++) {
                var id2 = dataMod.data[n].id;
                if ((id2.includes("llama") || id2.includes("gemma")) && !id2.includes("guard") && !id2.includes("whisper") && !id2.includes("vision")) {
                    modeloActivo = id2;
                    break;
                }
            }
        }
        // 3. Respaldo final: si sigue vacio, toma el primer modelo disponible que no sea audio/voz/guardia
        if (!modeloActivo) {
            for (var p = 0; p < dataMod.data.length; p++) {
                var id3 = dataMod.data[p].id;
                if (!id3.includes("whisper") && !id3.includes("guard") && !id3.includes("tts") && !id3.includes("orpheus")) {
                    modeloActivo = id3;
                    break;
                }
            }
        }
        // Respaldo absoluto: si despues de todos los filtros sigue vacio, toma el primer modelo de la lista sin importar cual sea
        if (!modeloActivo && dataMod.data.length > 0) {
            modeloActivo = dataMod.data[0].id;
        }

        // 2. Pedir respuesta al modelo (enviando solo las instrucciones y los ultimos 4 mensajes)
        var res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": "Bearer " + llave },
            body: JSON.stringify({ 
                model: modeloActivo, 
                messages: [historial[0]].concat(historial.slice(-4)), 
                max_tokens: 500 
            })
        });
        var data = await res.json();
        if (!res.ok) throw new Error(data.error ? data.error.message : "Error " + res.status);

        var respuesta = (data.choices[0].message.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
        if (!respuesta) throw new Error("El modelo no devolvió texto.");

        // Hacer que los links se puedan cliquear, hagan salto de linea y no se salgan del cuadro
        var textoConLinks = respuesta
            .replace(/(https?:\/\/[^\s]+)/g, '<br><a href="$1" target="_blank" style="color:#d63384; text-decoration:underline; word-break:break-all;">$1</a><br>')
            .replace(/\n/g, '<br>');

        document.getElementById(idCarga).innerHTML = textoConLinks;
        historial.push({ role: "assistant", content: respuesta });
        mensajes.scrollTop = mensajes.scrollHeight;
    } catch (err) {
        document.getElementById(idCarga).innerHTML = "No se pudo conectar: " + err.message;
    }
}

document.getElementById('btnMandar').onclick = mandarPregunta;
input.onkeypress = function(e) { if (e.key == 'Enter') mandarPregunta(); };