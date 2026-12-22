package expo.modules.quipudetection

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DetectorTest {
  @Test
  fun interbankDebitPurchase() {
    val movement = Detector.detect(
      "Realizaste un consumo de S/.40.00 en VM*ELECTROVIBE con tu Tarjeta de Débito.",
    )
    assertEquals(Movement(4000, "VM*ELECTROVIBE", Kind.EXPENSE), movement)
  }

  // Yape y Plin le avisan a quien recibe: es un ingreso, y quien pagó va como concepto.
  @Test
  fun yapeReceived() {
    val movement = Detector.detect("Yape! Juan Pérez te envió un pago por S/ 15")
    assertEquals(Movement(1500, "Juan Pérez", Kind.INCOME), movement)
  }

  @Test
  fun yapeReceivedUnderItsTitle() {
    val movement = Detector.detect("Confirmación de Pago\nYape! Juan Pérez te envió un pago por S/ 15")
    assertEquals(Movement(1500, "Juan Pérez", Kind.INCOME), movement)
  }

  @Test
  fun yapeReceivedWithCents() {
    val movement = Detector.detect("Confirmación de Pago\nYape! Juan Pérez te envió un pago por S/ 7.46")
    assertEquals(Movement(746, "Juan Pérez", Kind.INCOME), movement)
  }

  @Test
  fun plinReceived() {
    val movement = Detector.detect("Juan Pérez te ha plineado S/ 1.00")
    assertEquals(Movement(100, "Juan Pérez", Kind.INCOME), movement)
  }

  // Textos reales de Interbank y Yape, con otro nombre.
  @Test
  fun plinReceivedInInterbank() {
    val movement = Detector.detect("Juan Pérez te plineó S/1.00")
    assertEquals(Movement(100, "Juan Pérez", Kind.INCOME), movement)
  }

  @Test
  fun yapeReceivedWithSecurityCode() {
    val movement = Detector.detect("Confirmación de Pago\nIris Sal* te envió un pago por S/ 2. El cód. de seguridad es: 284")
    assertEquals(Movement(200, "Iris Sal*", Kind.INCOME), movement)
  }

  @Test
  fun interbankDebitPurchaseAtABar() {
    val movement = Detector.detect(
      "Realizaste un consumo de S/.198.40 en BOTEJON TABERNA LIMEA con tu Tarjeta de Débito.",
    )
    assertEquals(Movement(19_840, "BOTEJON TABERNA LIMEA", Kind.EXPENSE), movement)
  }

  // Texto real de Yape al pagar en una web, con otro comercio. El comercio va antes del monto.
  @Test
  fun yapeOnlinePurchase() {
    val body = "Tu pago en PAYU*TIENDA por S/99.0 fue exitoso."
    val expected = Movement(9900, "PAYU*TIENDA", Kind.EXPENSE)
    assertEquals(expected, Detector.detect("¡Yapeo aprobado!\n$body"))
    // Android puede traer el mismo texto dos veces: corto y expandido.
    assertEquals(expected, Detector.detect("¡Yapeo aprobado!\n$body\n$body"))
  }

  @Test
  fun yapeOnlinePurchaseKeepsPorInsideTheName() {
    val movement = Detector.detect("¡Yapeo aprobado!\nTu pago en Ventas por Mayor por S/ 1,250.50 fue exitoso.")
    assertEquals(Movement(125_050, "Ventas por Mayor", Kind.EXPENSE), movement)
  }

  @Test
  fun rejectedYapePurchaseIsNotAMovement() {
    assertNull(Detector.detect("¡Yapeo rechazado!\nTu pago en PAYU*TIENDA por S/99.0 no fue exitoso."))
    assertNull(Detector.detect("Yapeo no aprobado\nTu pago en PAYU*TIENDA por S/99.0 no se pudo realizar."))
  }

  // Compras en línea: el monto viene en palabras, «20 soles».
  @Test
  fun onlinePurchaseWithSolesInWords() {
    val movement = Detector.detect("Realizaste un consumo de 20 soles en Cineplanet.")
    assertEquals(Movement(2000, "Cineplanet", Kind.EXPENSE), movement)
    assertEquals(
      Movement(2050, "Cineplanet", Kind.EXPENSE),
      Detector.detect("Realizaste un consumo de 20.50 soles en Cineplanet."),
    )
    assertEquals(Movement(100, "Tambo", Kind.EXPENSE), Detector.detect("Pagaste 1 sol en Tambo."))
  }

  // El banco a veces oculta parte del nombre: se guarda tal cual y la persona lo corrige en la hoja.
  @Test
  fun maskedMerchantIsKeptAsItComes() {
    assertEquals(
      Movement(2000, "Cine**net", Kind.EXPENSE),
      Detector.detect("Realizaste un consumo de 20 soles en Cine**net."),
    )
    assertEquals(
      Movement(2000, "CINE**NET LIMA", Kind.EXPENSE),
      Detector.detect("Realizaste un consumo de S/ 20.00 en CINE**NET LIMA con tu Tarjeta de Débito."),
    )
  }

  @Test
  fun solesInWordsAndSymbolAreTheSameAmount() {
    val movement = Detector.detect("Realizaste un consumo de S/ 20.00 (20 soles) en Cineplanet.")
    assertEquals(2000, movement?.cents)
  }

  @Test
  fun symbolWinsOverSolesInTheMerchantName() {
    val movement = Detector.detect("Realizaste un consumo de S/ 20.00 en Tambo 2 Sol de Oro.")
    assertEquals(Movement(2000, "Tambo 2 Sol de Oro", Kind.EXPENSE), movement)
  }

  @Test
  fun balanceDoesNotHideAnAmountInWords() {
    val movement = Detector.detect("Realizaste un consumo de 20 soles en Wong. Saldo disponible: S/ 500.00")
    assertEquals(Movement(2000, "Wong", Kind.EXPENSE), movement)
  }

  // Leer solo «20 soles» daría un monto equivocado.
  @Test
  fun solesAndCentsInWordsAreNotRead() {
    assertNull(Detector.detect("Realizaste un consumo de 20 soles y 50 céntimos en Wong."))
    assertNull(Detector.detect("Realizaste un consumo de 20 soles con 50 céntimos en Wong."))
  }

  @Test
  fun doubtfulCommaInWordsIsNotRead() {
    assertNull(Detector.detect("Realizaste un consumo de 20,50 soles en Cineplanet."))
  }

  // «soles» dentro de otra palabra no es un monto.
  @Test
  fun wordStartingWithSolIsNotAnAmount() {
    assertNull(Detector.detect("Realizaste un consumo de 3 solicitudes en Cineplanet."))
  }

  // Quipu anota en soles: un consumo en dólares no se lee.
  @Test
  fun dollarPurchaseIsNotRead() {
    assertNull(Detector.detect("Realizaste un consumo de \$11.80 en OPENAI con tu Tarjeta de Débito."))
  }

  @Test
  fun realPromosAreNotMovements() {
    assertNull(Detector.detect("Compra desde S/500 con Interbank en Jockey Plaza del 18 al 20 de dic. y participa por TV's, viajes y más. Aplican TyC."))
    assertNull(Detector.detect("Disfruta de una hamburguesa + papas en Bembos a S/4.90 solo con Samsung Wallet. Aplican TyC."))
    assertNull(Detector.detect("Juan, tienes hasta S/600 preaprobado para pagar en cuotas. ¡Pide tu crédito aquí al toque!"))
    assertNull(Detector.detect("Juan, ¡tu Crédito Yape en cuotas!\nPara eso que necesitas hoy, antes de buscar en otro lado, pide hasta S/600 en Créditos Yape. Sujeto a evaluación crediticia."))
  }

  @Test
  fun incomeWithoutPayerStillCounts() {
    val movement = Detector.detect("Te envió un pago por S/ 15")
    assertEquals(Movement(1500, null, Kind.INCOME), movement)
  }

  @Test
  fun penAmount() {
    val movement = Detector.detect(
      "Realizaste un consumo de PEN40.00 en VM*ELECTROVIBE con tu Tarjeta de Débito.",
    )
    assertEquals(Movement(4000, "VM*ELECTROVIBE", Kind.EXPENSE), movement)
  }

  @Test
  fun googleWalletTextHasNoPaymentWord() {
    assertNull(Detector.detect("VM*ELECTROVIBE\nPEN40.00 con TD Clasica ••2971"))
  }

  @Test
  fun googleWalletPackageIsDropped() {
    val kept = Banks.keep(listOf("com.google.android.apps.walletnfcrel", "pe.com.interbank.mobilebanking"))
    assertEquals(setOf("pe.com.interbank.mobilebanking"), kept)
  }

  @Test
  fun promoWithAmountAndNoPaymentWord() {
    assertNull(Detector.detect("¿Qué harías con S/5,000? Crea tu primer Wardadito y participa por S/5,000."))
    assertNull(Detector.detect("¡Ahorra S/100 en Wong! Compra desde S/500 en alimentos y bebidas."))
    assertNull(Detector.detect("Inscríbete y participa con cada compra desde S/50 con tu Tarjeta Efectibank."))
    assertNull(Detector.detect("¡Olvídate de las fechas de pago! Afilia tus Tarjetas Visa BCP."))
  }

  @Test
  fun twoDifferentAmounts() {
    assertNull(Detector.detect("Realizaste un consumo de S/ 40.00 y otro de S/ 15.00 en Wong."))
  }

  @Test
  fun sameAmountTwiceIsOneMovement() {
    val movement = Detector.detect("Realizaste un consumo de S/ 40.00 en Wong. Total S/ 40.00.")
    assertEquals(Movement(4000, "Wong", Kind.EXPENSE), movement)
  }

  @Test
  fun doubtfulDecimalComma() {
    assertNull(Detector.detect("Pagaste S/ 40,50 en E.WONG."))
  }

  @Test
  fun commaAfterAFinishedAmountIsPunctuation() {
    val movement = Detector.detect("Pagaste S/ 40.00, en Wong.")
    assertEquals(Movement(4000, "Wong", Kind.EXPENSE), movement)
  }

  @Test
  fun merchantKeepsInternalDot() {
    val movement = Detector.detect("Pagaste S/ 20.00 en E.WONG con tu Tarjeta de Débito.")
    assertEquals(Movement(2000, "E.WONG", Kind.EXPENSE), movement)
  }

  @Test
  fun thousandsSeparator() {
    val movement = Detector.detect("Pagaste S/5,000 en Wong.")
    assertEquals(Movement(500_000, "Wong", Kind.EXPENSE), movement)
  }

  @Test
  fun bothKindsCancel() {
    assertNull(Detector.detect("Pagaste S/ 10.00 y además te envió S/ 10.00."))
  }

  @Test
  fun balanceAfterTheMovementIsNotAnotherAmount() {
    val movement = Detector.detect(
      "Realizaste un consumo de S/ 40.00 en Wong. Saldo disponible: S/ 1,250.00",
    )
    assertEquals(Movement(4000, "Wong", Kind.EXPENSE), movement)
  }

  @Test
  fun onlyABalanceIsNotAMovement() {
    assertNull(Detector.detect("Pagaste en Wong. Saldo S/ 1,250.00"))
  }

  @Test
  fun promoWithPaymentWordIsNotAMovement() {
    assertNull(Detector.detect("Acumula puntos con tu consumo desde S/ 500 en Wong."))
    assertNull(Detector.detect("Participa en el sorteo con cada consumo de S/ 50 en Plaza Vea."))
    assertNull(Detector.detect("Promoción: pagaste S/ 10 menos en Rappi."))
  }

  // Limitación conocida: una promo con «consumo», un monto y ninguna palabra de promo se ve igual
  // que un aviso real. No se guarda nada sin que la persona toque Guardar.
  @Test
  fun promoWithoutPromoWordIsDetectedAsAKnownLimit() {
    val movement = Detector.detect("Duplica tus puntos: consumo desde S/ 500 en Wong.")
    assertEquals(Movement(50_000, "Wong", Kind.EXPENSE), movement)
  }

  @Test
  fun merchantStartingWithConIsKept() {
    val movement = Detector.detect("Pagaste S/ 12.00 en Con Fuego con tu Tarjeta de Débito.")
    assertEquals(Movement(1200, "Con Fuego", Kind.EXPENSE), movement)
  }

  // Limitación conocida: «con» y «por» rodeados de espacios cierran el nombre del comercio.
  @Test
  fun merchantStopsAtConOrPorInsideTheName() {
    assertEquals(
      Movement(3000, "Pollo", Kind.EXPENSE),
      Detector.detect("Pagaste S/ 30.00 en Pollo con Papas SAC con tu Tarjeta."),
    )
    assertEquals(
      Movement(3000, "Pagos", Kind.EXPENSE),
      Detector.detect("Pagaste S/ 30.00 en Pagos por Mayor."),
    )
  }
}

class NoticeTest {
  @Test
  fun expenseSaysWhereAndTheBank() {
    val body = noticeBody(Movement(4000, "VM*ELECTROVIBE", Kind.EXPENSE), "Interbank")
    assertEquals("S/ 40.00 en VM*ELECTROVIBE · Interbank", body)
    assertEquals("Detectamos un posible gasto", noticeTitle(Kind.EXPENSE))
  }

  @Test
  fun incomeSaysWhoPaid() {
    assertEquals("S/ 15.00 de Juan Pérez · Yape", noticeBody(Movement(1500, "Juan Pérez", Kind.INCOME), "Yape"))
    assertEquals("Detectamos un posible ingreso", noticeTitle(Kind.INCOME))
  }

  @Test
  fun withoutANameOnlyTheBank() {
    assertEquals("S/ 5,000.05 · BCP", noticeBody(Movement(500_005, null, Kind.EXPENSE), "BCP"))
  }
}

class RecentTest {
  @Test
  fun updateInsideTwoMinutesIsDuplicate() {
    val recent = Recent()
    val first = 1_000_000L
    assertEquals(false, recent.duplicate("key", 4000, "VM*ELECTROVIBE", first))
    assertEquals(true, recent.duplicate("key", 4000, "VM*ELECTROVIBE", first + 90_000))
  }

  @Test
  fun samePurchaseAfterTwoMinutesCountsAgain() {
    val recent = Recent()
    val first = 1_000_000L
    recent.duplicate("key", 4000, "VM*ELECTROVIBE", first)
    assertEquals(false, recent.duplicate("key", 4000, "VM*ELECTROVIBE", first + 121_000))
  }

  @Test
  fun differentKeyIsNotDuplicate() {
    val recent = Recent()
    val at = 1_000_000L
    recent.duplicate("one", 4000, "Wong", at)
    assertEquals(false, recent.duplicate("two", 4000, "Wong", at + 1_000))
  }
}
