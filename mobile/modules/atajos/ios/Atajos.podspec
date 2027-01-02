Pod::Spec.new do |s|
  s.name           = 'Atajos'
  s.version        = '1.0.0'
  s.summary        = 'Los atajos del ícono de Triggui'
  s.description    = 'Lo que sale al dejar el dedo en el ícono de Triggui, en iPhone'
  s.author         = 'Triggui'
  s.homepage       = 'https://triggui.com'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.swift'
end
