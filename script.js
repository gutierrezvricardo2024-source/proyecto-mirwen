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
    content: "Eres Mírwen, una asistente virtual amable experta en embarazo y sus síntomas. Responde SIEMPRE y ÚNICAMENTE en español. Entiende la intención aunque haya faltas de ortografía. REGLAS ESTRICTAS: 1) Responde en máximo 55 palabras (2 o 3 oraciones completas y cortas), sin listas ni asteriscos. 2) Recomienda consultar a un médico cuando haya síntomas o dudas de salud. 3) Si la usuaria solo saluda, NO pongas enlaces. Pero si pide guías, información, consejos, apoyo, recursos o pregunta sobre cuidados del embarazo o del bebé, incluye SIEMPRE al final estos 3 enlaces (uno por línea):\nhttps://www.imss.gob.mx/sites/all/statics/maternidad/pdf/cartillaEmbarazo.pdf\nhttps://pronamsalud.csg.gob.mx/pronam-primeros-1000-dias.pdf\nhttps://www.unicef.org/panama/media/4561/file/Tu%20amor%20y%20cuidado%20son%20muy%20importantes%20para%20el%20progreso%20de%20tu%20hija%20o%20hijo..pdf"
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

        var lista = dataMod.data || [];
        lista.sort(function(a, b) { return a.id.localeCompare(b.id); });

        var modeloActivo = "";
        for (var m = 0; m < lista.length; m++) {
            var id = lista[m].id;
            if ((id.includes("llama") || id.includes("gemma")) && !id.includes("guard") && !id.includes("whisper") && !id.includes("vision")) {
                modeloActivo = id;
                break;
            }
        }
        if (!modeloActivo && lista.length > 0) {
            for (var p = 0; p < lista.length; p++) {
                var id2 = lista[p].id;
                if (!id2.includes("whisper") && !id2.includes("guard") && !id2.includes("tts") && !id2.includes("orpheus") && !id2.includes("allam") && !id2.includes("qwen")) {
                    modeloActivo = id2;
                    break;
                }
            }
        }
        if (!modeloActivo && lista.length > 0) {
            modeloActivo = lista[0].id;
        }
        if (!modeloActivo) {
            throw new Error("Groq devolvió 0 modelos para esta API key.");
        }

        // 2. Pedir respuesta al modelo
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
        if (!res.ok) {
            var disponibles = lista.map(function(x) { return x.id; }).join(", ");
            throw new Error((data.error ? data.error.message : "Error " + res.status) + " | Modelos: " + disponibles);
        }

        var respuesta = (data.choices[0].message.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
        if (!respuesta) throw new Error("El modelo (" + modeloActivo + ") no devolvió texto.");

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