package com.agrilink;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermission;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.EnumSet;
import java.util.HexFormat;
import java.util.Set;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class FaydaIdentityService {
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private final JdbcTemplate jdbc;
    private final byte[] secret;

    public FaydaIdentityService(JdbcTemplate jdbc, @Value("${agrilink.fayda.hmac-key:}") String configuredSecret) {
        this.jdbc = jdbc;
        this.secret = configuredSecret.isBlank() ? loadOrCreateLocalSecret() : configuredSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        if (this.secret.length < 32)
            throw new IllegalStateException("The Fayda identifier key must contain at least 32 bytes.");
    }

    public void save(long userId, String fin) {
        if (fin == null || !fin.matches("\\d{12}"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a 12-digit Fayda FIN.");
        String hash = hash(fin);
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM fayda_identities WHERE fin_hash=?", Integer.class, hash);
        if (count != null && count > 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That Fayda FIN is already linked to an AgriLink account.");
        try { jdbc.update("INSERT INTO fayda_identities(user_id,fin_hash,last_four) VALUES(?,?,?)", userId, hash, fin.substring(8)); }
        catch (DuplicateKeyException e) { throw new ResponseStatusException(HttpStatus.CONFLICT, "That Fayda FIN is already linked to an AgriLink account."); }
    }

    public String maskedForUser(long userId) {
        var rows = jdbc.query("SELECT last_four FROM fayda_identities WHERE user_id=?", (rs, row) -> rs.getString(1), userId);
        return rows.isEmpty() ? null : "********" + rows.getFirst();
    }

    private String hash(String fin) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secret, HMAC_ALGORITHM));
            return HexFormat.of().formatHex(mac.doFinal(fin.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) { throw new IllegalStateException("Could not protect the Fayda FIN.", e); }
    }

    private static byte[] loadOrCreateLocalSecret() {
        Path path = Path.of(".agrilink-fayda-hmac-key").toAbsolutePath().normalize();
        try {
            if (Files.exists(path)) return Files.readAllBytes(path);
            byte[] generated = new byte[32]; new SecureRandom().nextBytes(generated);
            try { Files.write(path, generated, java.nio.file.StandardOpenOption.CREATE_NEW, java.nio.file.StandardOpenOption.WRITE); }
            catch (java.nio.file.FileAlreadyExistsException ignored) { return Files.readAllBytes(path); }
            try { Files.setPosixFilePermissions(path, EnumSet.of(PosixFilePermission.OWNER_READ, PosixFilePermission.OWNER_WRITE)); }
            catch (UnsupportedOperationException ignored) { /* Windows uses the current user's file permissions. */ }
            return generated;
        } catch (IOException e) { throw new IllegalStateException("Could not load or create the local Fayda identifier key.", e); }
    }
}
