import 'package:flutter/material.dart';

import '../models/address.dart';
import '../models/cart.dart';
import '../services/shop_api.dart';
import '../utils/format.dart';

/// Niveau 3 : envoie le panier à WooCommerce et crée la commande
/// (paiement à la livraison). Elle apparaît dans WooCommerce > Commandes.
class CheckoutPage extends StatefulWidget {
  const CheckoutPage({super.key, this.api});

  final ShopApi? api;

  @override
  State<CheckoutPage> createState() => _CheckoutPageState();
}

class _CheckoutPageState extends State<CheckoutPage> {
  late final ShopApi _api = widget.api ??ShopApi.instance;
  final _form = GlobalKey<FormState>();
  final _firstName = TextEditingController();
  final _lastName = TextEditingController();
  final _address = TextEditingController();
  final _postcode = TextEditingController();
  final _city = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  bool _sending = false;

  @override
  void dispose() {
    for (final c in [
      _firstName, _lastName, _address, _postcode, _city, _email, _phone,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _sending = true);
    try {
      final orderId = await _api.placeOrder(
        cart.items,
        Address(
          firstName: _firstName.text.trim(),
          lastName: _lastName.text.trim(),
          address1: _address.text.trim(),
          postcode: _postcode.text.trim(),
          city: _city.text.trim(),
          email: _email.text.trim(),
          phone: _phone.text.trim(),
        ),
      );
      cart.clear();
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (context) => AlertDialog(
          icon: const Icon(Icons.check_circle_outline),
          title: const Text('Commande enregistrée'),
          content: Text(
            'Votre commande n° $orderId a bien été enregistrée.\n'
            'Paiement à la livraison.',
          ),
          actions: [
            FilledButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('OK'),
            ),
          ],
        ),
      );
      if (mounted) Navigator.popUntil(context, (r) => r.isFirst);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('$e'), duration: const Duration(seconds: 6)),
      );
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  String? _required(String? v) =>
      v == null || v.trim().isEmpty ? 'Champ obligatoire' : null;

  Widget _field(
    TextEditingController c,
    String label, {
    TextInputType? keyboard,
    String? Function(String?)? validator,
    Iterable<String>? autofill,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        controller: c,
        decoration: InputDecoration(labelText: label),
        keyboardType: keyboard,
        autofillHints: autofill,
        textInputAction: TextInputAction.next,
        validator: validator ?? _required,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Commande')),
      body: Form(
        key: _form,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text(
              '${cart.count} article(s) — ${formatEuros(cart.total)}',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 4),
            const Text('Paiement à la livraison'),
            const SizedBox(height: 16),
            _field(_firstName, 'Prénom',
                autofill: const [AutofillHints.givenName]),
            _field(_lastName, 'Nom',
                autofill: const [AutofillHints.familyName]),
            _field(_address, 'Adresse',
                autofill: const [AutofillHints.streetAddressLine1]),
            _field(
              _postcode,
              'Code postal',
              keyboard: TextInputType.number,
              autofill: const [AutofillHints.postalCode],
              validator: (v) => RegExp(r'^\d{5}$').hasMatch(v?.trim() ?? '')
                  ? null
                  : 'Code postal à 5 chiffres',
            ),
            _field(_city, 'Ville', autofill: const [AutofillHints.addressCity]),
            _field(
              _email,
              'E-mail',
              keyboard: TextInputType.emailAddress,
              autofill: const [AutofillHints.email],
              validator: (v) => RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
                      .hasMatch(v?.trim() ?? '')
                  ? null
                  : 'E-mail invalide',
            ),
            _field(
              _phone,
              'Téléphone',
              keyboard: TextInputType.phone,
              autofill: const [AutofillHints.telephoneNumber],
            ),
            const SizedBox(height: 8),
            FilledButton(
              onPressed: _sending || cart.isEmpty ? null : _submit,
              child: _sending
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Text('Valider la commande'),
            ),
          ],
        ),
      ),
    );
  }
}
