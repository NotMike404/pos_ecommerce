ALTER TABLE "usuarios" RENAME COLUMN "correo" TO "email";
ALTER TABLE "usuarios" RENAME COLUMN "contrasena" TO "password";
ALTER INDEX "usuarios_correo_key" RENAME TO "usuarios_email_key";