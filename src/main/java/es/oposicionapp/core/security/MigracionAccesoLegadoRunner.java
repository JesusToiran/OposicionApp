package es.oposicionapp.core.security;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "oposicionapp.auth.migrar-legado", havingValue = "true")
public class MigracionAccesoLegadoRunner implements CommandLineRunner {
    private final CuentasService cuentas;
    private final ConfigurableApplicationContext context;
    private final String correo;
    private final String clave;

    public MigracionAccesoLegadoRunner(CuentasService cuentas, ConfigurableApplicationContext context,
            @Value("${oposicionapp.auth.correo-propietario}") String correo) throws Exception {
        this.cuentas = cuentas;
        this.context = context;
        this.correo = correo;
        this.clave = Files.readString(Path.of("/run/secrets/spring.security.user.password"), StandardCharsets.UTF_8).strip();
    }

    @Override
    public void run(String... args) {
        boolean creada = cuentas.migrarPropietarioLegado(correo, clave);
        System.out.println("MIGRACION_ACCESO_LEGADO=" + (creada ? "CREADA" : "YA_EXISTE"));
        context.close();
    }
}
