Pod::Spec.new do |s|
  s.name           = 'Compras'
  s.version        = '1.0.0'
  s.summary        = 'El plan de Triggui, con la App Store'
  s.description    = 'Cuánto cuesta el plan de Triggui, comprarlo y saber si este teléfono ya lo tiene, con StoreKit 2'
  s.author         = 'Triggui'
  s.homepage       = 'https://triggui.com'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'StoreKit'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.swift'
end
