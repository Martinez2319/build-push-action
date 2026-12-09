target "demo" {
  context    = "./examples/demo"
  dockerfile = "Dockerfile"
  tags       = ["idsm41/validacion-bake:test"]
  output     = ["type=docker"]
}

target "validate-demo" {
  inherits = ["demo"]
  call     = "check"
}
