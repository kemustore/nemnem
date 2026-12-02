/* ============================================================
   VIOLA — java-engine/ViolaEngine.java
   Optional standalone engine (NOT required for the website).

   A small console tool that can:
     - validate a VIOLA backup JSON (structural check)
     - print statistics
     - generate a fresh backup skeleton

   Compile:  javac ViolaEngine.java
   Run:      java ViolaEngine stats viola-backup.json
             java ViolaEngine new-backup out.json

   Uses only the JDK. No external dependencies.
   ============================================================ */

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class ViolaEngine {

    /* ------------------------------------------------------
       Minimal JSON helpers (intentionally dependency-free).
       We only need top-level counts + a few string fields,
       so regex-based extraction is sufficient and safe here.
       ------------------------------------------------------ */

    private static int countArrayItems(String json, String key) {
        // find "key" : [ ... ] and count top-level objects / strings
        int idx = json.indexOf("\"" + key + "\"");
        if (idx < 0) return 0;
        int open = json.indexOf('[', idx);
        if (open < 0) return 0;

        int depth = 0;
        int count = 0;
        boolean inString = false;
        boolean escaped = false;

        for (int i = open; i < json.length(); i++) {
            char c = json.charAt(i);
            if (inString) {
                if (escaped) {
                    escaped = false;
                } else if (c == '\\') {
                    escaped = true;
                } else if (c == '"') {
                    inString = false;
                }
                continue;
            }
            if (c == '"') { inString = true; continue; }
            if (c == '[' || c == '{') {
                depth++;
                if (depth == 2 && c == '{') count++;
                continue;
            }
            if (c == ']' || c == '}') {
                depth--;
                if (depth == 0) break;
            }
        }
        return count;
    }

    private static String stringField(String json, String key, String fallback) {
        Matcher m = Pattern.compile(
                "\"" + Pattern.quote(key) + "\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\""
        ).matcher(json);
        if (m.find()) {
            return m.group(1).replace("\\\"", "\"").replace("\\\\", "\\");
        }
        return fallback;
    }

    private static boolean booleanField(String json, String key) {
        Matcher m = Pattern.compile(
                "\"" + Pattern.quote(key) + "\"\\s*:\\s*(true|false)"
        ).matcher(json);
        return m.find() && m.group(1).equals("true");
    }

    /* ------------------------------------------------------
       Commands
       ------------------------------------------------------ */

    private static void stats(String path) throws IOException {
        String json = new String(Files.readAllBytes(Paths.get(path)), StandardCharsets.UTF_8);

        if (!json.contains("\"__viola\"")) {
            System.out.println("!! This does not look like a VIOLA backup file.");
            return;
        }

        System.out.println("====================================================");
        System.out.println(" VIOLA — BACKUP STATISTICS (Java Engine)");
        System.out.println("====================================================");
        System.out.println(" Exported at : " + stringField(json, "exportedAt", "?"));
        System.out.println("----------------------------------------------------");

        String[] keys = {"letters", "reasons", "memories", "dreams",
                         "gifts", "garden", "secret", "music"};
        for (String k : keys) {
            System.out.printf(" %-10s : %d%n", k, countArrayItems(json, k));
        }

        System.out.println("----------------------------------------------------");
        System.out.println(" Name        : " + stringField(json, "name", "?"));
        String start = stringField(json, "startDate", "?");
        System.out.println(" Start date  : " + start);
        System.out.println(" Theme       : " + stringField(json, "theme", "?"));
        System.out.println(" Accent      : " + stringField(json, "accent", "?"));
        System.out.println(" Music on    : " + booleanField(json, "musicEnabled"));
        System.out.println(" Effects on  : " + booleanField(json, "effectsEnabled"));
        System.out.println("====================================================");

        try {
            LocalDate d0 = LocalDate.parse(start);
            long days = ChronoUnit.DAYS.between(d0, LocalDate.now());
            System.out.printf(" Together for: %d days  (%.2f years)%n", days, days / 365.25);
        } catch (Exception ignored) {
            System.out.println(" Could not parse start date.");
        }
    }

    private static void newBackup(String out) throws IOException {
        String today = LocalDate.now().toString();
        String json = "{\n" +
                "  \"__viola\": true,\n" +
                "  \"version\": 1,\n" +
                "  \"exportedAt\": \"" + today + "T00:00:00\",\n" +
                "  \"data\": {\n" +
                "    \"settings\": {\n" +
                "      \"name\": \"ڤيولا\",\n" +
                "      \"startDate\": \"" + today + "\",\n" +
                "      \"theme\": \"dark\",\n" +
                "      \"accent\": \"#c9a7ff\",\n" +
                "      \"musicEnabled\": true,\n" +
                "      \"effectsEnabled\": true,\n" +
                "      \"secretPassword\": \"violet\"\n" +
                "    },\n" +
                "    \"letters\": [],\n" +
                "    \"reasons\": [],\n" +
                "    \"memories\": [],\n" +
                "    \"dreams\": [],\n" +
                "    \"gifts\": [],\n" +
                "    \"garden\": [],\n" +
                "    \"secret\": [],\n" +
                "    \"music\": [],\n" +
                "    \"games\": {}\n" +
                "  }\n" +
                "}\n";

        Files.write(Paths.get(out), json.getBytes(StandardCharsets.UTF_8));
        System.out.println("Wrote " + out);
    }

    private static void usage() {
        System.out.println("VIOLA — Java Engine");
        System.out.println("Usage:");
        System.out.println("  java ViolaEngine stats <backup.json>");
        System.out.println("  java ViolaEngine new-backup [out.json]");
    }

    public static void main(String[] args) {
        if (args.length == 0) { usage(); return; }

        try {
            switch (args[0].toLowerCase()) {
                case "stats":
                    if (args.length < 2) { usage(); return; }
                    stats(args[1]);
                    break;
                case "new-backup":
                    newBackup(args.length > 1 ? args[1] : "viola-backup-new.json");
                    break;
                default:
                    System.out.println("Unknown command: " + args[0]);
                    usage();
            }
        } catch (IOException e) {
            System.err.println("I/O error: " + e.getMessage());
        } catch (Exception e) {
            System.err.println("Error: " + e.getMessage());
        }
    }
}