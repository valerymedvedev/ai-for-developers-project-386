import "@typespec/http";

using TypeSpec.Http;

@service(#{ title: "Call Calendar" })
namespace CallCalendar;

model Health {
  status: "ok";
}

@tag("Health")
@get
@route("/api/health")
op health(): Health;
