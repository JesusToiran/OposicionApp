package es.oposicionapp.core.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@ConditionalOnProperty(name = "oposicionapp.correo.habilitado", havingValue = "true")
public class EnviadorSmtp implements CorreoAcceso.Enviador {
	private final JavaMailSender correo;
	private final String remitente;

	public EnviadorSmtp(JavaMailSender correo,
			@Value("${oposicionapp.correo.remitente}") String remitente) {
		this.correo = correo;
		this.remitente = remitente;
	}

	@Override
	public void enviar(String destinatario, String asunto, String cuerpo) {
		SimpleMailMessage mensaje = new SimpleMailMessage();
		mensaje.setFrom(remitente);
		mensaje.setReplyTo(remitente);
		mensaje.setTo(destinatario);
		mensaje.setSubject(asunto);
		mensaje.setText(cuerpo);
		correo.send(mensaje);
	}
}
