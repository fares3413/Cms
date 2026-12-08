/// Adresse de facturation / livraison envoyée au checkout.
class Address {
  const Address({
    required this.firstName,
    required this.lastName,
    required this.address1,
    required this.city,
    required this.postcode,
    required this.email,
    required this.phone,
    this.country = 'FR',
  });

  final String firstName;
  final String lastName;
  final String address1;
  final String city;
  final String postcode;
  final String email;
  final String phone;
  final String country;

  Map<String, String> toJson() => {
        'first_name': firstName,
        'last_name': lastName,
        'address_1': address1,
        'city': city,
        'postcode': postcode,
        'country': country,
        'email': email,
        'phone': phone,
      };
}
